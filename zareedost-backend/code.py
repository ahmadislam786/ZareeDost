from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import joblib
import pandas as pd
import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from pydantic import BaseModel
from groq import Groq
import os

load_dotenv()
app = FastAPI()

# Allow Expo Go / React Native requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Groq AI Setup ---
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY", "YOUR_GROQ_API_KEY_HERE"))

class ChatRequest(BaseModel):
    message: str

# --- Load ML Model ---
model = joblib.load("crop_model.pkl")

@app.get("/")
def health_check():
    return {"status": "ok", "service": "ZareeDost API", "version": "2.0"}

# --- 1. Proactive Weather Alerts ---
@app.get("/api/v1/proactive-weather")
def get_weather_advice(lat: float, lon: float, crop: str):
    api_key = os.getenv("OPENWEATHER_API_KEY", "YOUR_KEY_HERE")
    url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={api_key}&units=metric"
    try:
        resp = requests.get(url, timeout=6).json()
        if 'main' not in resp:
            raise ValueError(resp.get('message', 'Unknown error'))
        temp     = resp['main']['temp']
        humidity = resp['main']['humidity']
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Weather service unavailable: {str(e)}")

    alert_level = "Low"
    advice = "Weather is stable. Monitor your crops regularly."

    if crop.lower() == 'wheat':
        if humidity > 80 and 15 <= temp <= 25:
            alert_level = "High"
            advice = f"Wheat Rust Risk: Temp {temp}°C + Humidity {humidity}% is optimal for Puccinia. Apply propiconazole immediately."
        elif temp > 40:
            alert_level = "High"
            advice = f"Heat stress detected ({temp}°C). Irrigate early morning. Avoid noon watering."
    elif crop.lower() == 'rice':
        if humidity > 85 and 24 <= temp <= 28:
            alert_level = "High"
            advice = f"Rice Blast Alert: Conditions optimal for Magnaporthe oryzae. Apply tricyclazole."
    else:
        if humidity > 80 and temp > 25:
            alert_level = "High"
            advice = f"High humidity ({humidity}%) detected. Fungal risk is HIGH for {crop}. Apply preventive fungicide."

    return {"temp": temp, "humidity": humidity, "alert_level": alert_level, "message": advice}

# --- 2. Satellite/Soil Suitability (simple, kept for compatibility) ---
@app.get("/api/v1/suitability")
def predict_crop(lat: float, lon: float):
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&hourly=soil_temperature_6cm,relative_humidity_2m"
        f"&current_weather=true"
    )
    try:
        data      = requests.get(url, timeout=8).json()
        soil_temp = data['hourly']['soil_temperature_6cm'][0]
        rel_humid = data['hourly']['relative_humidity_2m'][0]
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Open-Meteo unavailable: {str(e)}")

    input_data = pd.DataFrame(
        [[90, 42, 43, soil_temp, rel_humid, 6.5, 200]],
        columns=['N', 'P', 'K', 'TEMP', 'RELATIVE_HUMIDITY', 'SOIL_PH', 'WATERREQUIRED']
    )
    prediction = model.predict(input_data)
    return {
        "recommended_crop": prediction[0],
        "soil_data": {"temp": soil_temp, "humidity": rel_humid}
    }

# --- 3. Land Analysis — Historical Data Fusion (Polygon centroid analysis) ---
@app.get("/api/v1/land-analysis")
def analyze_land(lat: float, lon: float):
    try:
        # Step 1: 3-Year Historical Climate (2023-2025) via Open-Meteo Archive
        hist_url = (
            f"https://archive-api.open-meteo.com/v1/archive"
            f"?latitude={lat}&longitude={lon}"
            f"&start_date=2023-01-01&end_date=2025-12-31"
            f"&daily=temperature_2m_max,precipitation_sum"
            f"&timezone=auto"
        )
        h_data   = requests.get(hist_url, timeout=15).json()
        precip   = [v for v in h_data['daily']['precipitation_sum'] if v is not None]
        temps    = [v for v in h_data['daily']['temperature_2m_max']  if v is not None]
        avg_rain = round(sum(precip) / 3, 1)          # total over 3 yrs ÷ 3 = annual avg
        avg_temp = round(sum(temps)  / len(temps), 1)  # daily avg over 3 yrs

        # Step 2: Current Soil Health (real-time)
        soil_url = (
            f"https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            f"&hourly=soil_moisture_7_to_28cm,relative_humidity_2m"
        )
        s_data     = requests.get(soil_url, timeout=8).json()
        curr_moist = s_data['hourly']['soil_moisture_7_to_28cm'][0]
        curr_humid = s_data['hourly']['relative_humidity_2m'][0]

        # Step 3: ML Prediction — features match Colab training columns exactly
        features = pd.DataFrame(
            [[90, 42, 43, avg_temp, curr_humid, 6.5, avg_rain]],
            columns=['N', 'P', 'K', 'TEMP', 'RELATIVE_HUMIDITY', 'SOIL_PH', 'WATERREQUIRED']
        )
        prediction = model.predict(features)[0]

        return {
            "crop":  prediction,
            "stats": {
                "rainfall": avg_rain,
                "temp":     avg_temp,
                "moisture": round(curr_moist, 3),
                "humidity": curr_humid,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- 3. Live Mandi Rates ---
@app.get("/api/v1/mandi-rates")
def get_mandi_rates():
    return [
        {"crop": "Wheat",     "price": "4,150 PKR", "unit": "40kg", "icon": "grain",          "trend": "+2.3%"},
        {"crop": "Rice",      "price": "8,900 PKR", "unit": "40kg", "icon": "rice",           "trend": "+3.1%"},
        {"crop": "Cotton",    "price": "8,200 PKR", "unit": "40kg", "icon": "leaf",           "trend": "+0.8%"},
        {"crop": "Maize",     "price": "3,100 PKR", "unit": "40kg", "icon": "corn",           "trend": "-1.2%"},
        {"crop": "Sugarcane", "price": "2,200 PKR", "unit": "40kg", "icon": "grass",          "trend": "+0.5%"},
        {"crop": "Sunflower", "price": "5,300 PKR", "unit": "40kg", "icon": "flower-outline", "trend": "-0.7%"},
    ]

# --- 4. ZareeExpert — Gemini AI Chat ---
@app.post("/api/v1/chat")
async def chat_with_expert(request: ChatRequest):
    system_instruction = (
        "You are ZareeExpert, a digital agricultural consultant for Pakistani farmers. "
        "Provide short (3-5 sentences max), actionable, and empathetic advice. "
        "Use simple English and, if appropriate, common Roman Urdu terms "
        "(like 'khad' for fertilizer, 'beej' for seeds, 'paani' for water, 'fasal' for crop). "
        "Focus on local Pakistani crops: Wheat (Gandum), Cotton (Kapas), Rice (Chawal), Sugarcane (Ganna). "
        "Always end with one practical tip the farmer can act on today."
    )
    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": request.message}
            ],
            temperature=0.7,
            max_tokens=300
        )
        return {"reply": response.choices[0].message.content}
    except Exception as e:
        print(f"Groq Error: {e}")
        return {"reply": "Maaf kijie, I am having trouble connecting right now. Please try again in a moment!"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)