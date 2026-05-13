const HANOI_COORDS = { lat: 21.0285, lon: 105.8542 };
const WEATHER_CACHE_KEY = 'cachedWeather';
const WEATHER_CACHE_TIME = 10 * 60 * 1000;
const FETCH_TIMEOUT = 5000;

async function fetchWeather(){
  const weatherWidget = document.getElementById('weather-badge');
  const tempEl = document.getElementById('wx-temp');
  const iconEl = document.getElementById('wx-icon');
  const condEl = document.getElementById('wx-condition');
  
  const cachedData = StorageHelper.get(WEATHER_CACHE_KEY);
  if (cachedData) {
    // Khởi tạo nhanh với cache
    renderWeather(cachedData);
  } else {
    if(!tempEl.textContent || tempEl.textContent === '--') {
      tempEl.textContent = '...';
      iconEl.textContent = '⏳';
      condEl.textContent = 'Đang tải...';
    }
  }

  let lat, lon;
  
  try {
    const pos = await new Promise((resolve, reject) => {
      const geoTimeout = setTimeout(() => reject(new Error('Geolocation timeout')), 10000);
      navigator.geolocation.getCurrentPosition(
        (p) => { clearTimeout(geoTimeout); resolve(p); },
        (e) => { clearTimeout(geoTimeout); reject(e); },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
      );
    });
    lat = pos.coords.latitude;
    lon = pos.coords.longitude;
  } catch (e) {
    // Geolocation fail
    lat = HANOI_COORDS.lat;
    lon = HANOI_COORDS.lon;
  }

  let attempts = 0;
  let success = false;
  let currentData = null;

  while (attempts < 2 && !success) {
    attempts++;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
      
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`, { signal: controller.signal });
      clearTimeout(timeoutId);
      
      if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
      
      const d = await r.json();
      currentData = d.current;
      success = true;
      // API success
    } catch (e) {
      if (e.name === 'AbortError') {
        // Fetch timeout
      } else {
        // API error
      }
    }
  }

  if (success && currentData) {
    let city = 'Hà Nội';
    try {
      const geoController = new AbortController();
      const geoTimeout = setTimeout(() => geoController.abort(), 3000);
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, { signal: geoController.signal });
      clearTimeout(geoTimeout);
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        city = geoData.address?.city || 
               geoData.address?.town || 
               geoData.address?.village ||
               geoData.address?.county ||
               geoData.address?.state || 'Không xác định';
      }
    } catch (e) {
      if (lat !== HANOI_COORDS.lat) city = 'Không xác định';
    }

    const weatherObj = {
      temp: currentData.temperature_2m,
      humidity: currentData.relative_humidity_2m,
      wind: currentData.wind_speed_10m,
      code: currentData.weather_code,
      location: city,
      time: Date.now()
    };

    StorageHelper.set(WEATHER_CACHE_KEY, weatherObj);

    renderWeather(weatherObj);
  } else {
    const cachedData = StorageHelper.get(WEATHER_CACHE_KEY);
    if (cachedData) {
      // API failed, using stale cache
      renderWeather(cachedData);
    } else {
      weatherWidget.classList.add('error');
      condEl.textContent = 'Lỗi kết nối';
    }
  }
}

function renderWeather(data) {
  const weatherWidget = document.getElementById('weather-badge');
  weatherWidget.classList.remove('error');

  document.getElementById('wx-temp').textContent = `${Math.round(data.temp)}°C`;
  
  const humidityEl = document.getElementById('wx-humidity');
  if(humidityEl) humidityEl.textContent = `${data.humidity}%`;
  
  const windEl = document.getElementById('wx-wind');
  if(windEl) windEl.textContent = `${Math.round(data.wind)}km/h`;
  
  const wx = getWeatherInfo(data.code, data.temp);
  document.getElementById('wx-icon').textContent = wx.icon;
  document.getElementById('wx-condition').textContent = wx.condition;
  
  const locEl = document.getElementById('weather-location');
  if(locEl) locEl.textContent = data.location || 'Không xác định';
  
  const hasLocation = data.location && data.location.trim() !== '' && data.location !== 'Không xác định';
  if (!hasLocation) {
    weatherWidget.classList.add('compact');
  } else {
    weatherWidget.classList.remove('compact');
  }
}

function getWeatherInfo(code, temp){
  const isNight = new Date().getHours() >= 18 || new Date().getHours() < 6;
  const weatherTypes = {
    0: { icon: isNight ? '🌙' : '☀️', condition: 'Trời quang', type: 'clear' },
    1: { icon: isNight ? '🌙' : '☀️', condition: 'Ít mây', type: 'clear' },
    2: { icon: '⛅', condition: 'Nhiều mây', type: 'clouds' },
    3: { icon: '☁️', condition: 'âm u', type: 'clouds' },
    45: { icon: '🌫️', condition: 'Sương mù', type: 'mist' },
    48: { icon: '🌫️', condition: 'Sương mù', type: 'mist' },
    51: { icon: '🌦️', condition: 'Mưa nhẹ', type: 'drizzle' },
    53: { icon: '🌦️', condition: 'Mưa', type: 'drizzle' },
    55: { icon: '🌧️', condition: 'Mưa', type: 'rain' },
    61: { icon: '🌧️', condition: 'Mưa nhẹ', type: 'rain' },
    63: { icon: '🌧️', condition: 'Mưa vừa', type: 'rain' },
    65: { icon: '🌧️', condition: 'Mưa to', type: 'rain' },
    71: { icon: '❄️', condition: 'Tuyết nhẹ', type: 'snow' },
    73: { icon: '❄️', condition: 'Tuyết', type: 'snow' },
    75: { icon: '🌨️', condition: 'Tuyết to', type: 'snow' },
    80: { icon: '🌦️', condition: 'Mưa rào', type: 'rain' },
    81: { icon: '🌧️', condition: 'Mưa rào', type: 'rain' },
    82: { icon: '⛈️', condition: 'Mưa lớn', type: 'thunderstorm' },
    95: { icon: '⛈️', condition: 'Giông', type: 'thunderstorm' },
    96: { icon: '⛈️', condition: 'Giông', type: 'thunderstorm' },
    99: { icon: '⛈️', condition: 'Giông nặng', type: 'thunderstorm' }
  };
  return weatherTypes[code] || { icon: isNight ? '🌙' : '☀️', condition: 'Trời quang', type: 'clear' };
}



