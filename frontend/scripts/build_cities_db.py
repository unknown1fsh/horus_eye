import urllib.request
import zipfile
import io
import json
import os
import math

GEONAMES_URL = "http://download.geonames.org/export/dump/cities15000.zip"
OUTPUT_DIR = r"c:\projects_beta\horus_eye\frontend\public\geo"
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "cities.json")

COMMON_OFFSETS = {
    'Europe/Istanbul': 3,
    'Europe/Moscow': 3,
    'Europe/London': 0,
    'Europe/Paris': 1,
    'Europe/Berlin': 1,
    'Europe/Rome': 1,
    'Europe/Madrid': 1,
    'Europe/Athens': 2,
    'Europe/Kyiv': 2,
    'Europe/Minsk': 3,
    'America/New_York': -5,
    'America/Chicago': -6,
    'America/Denver': -7,
    'America/Los_Angeles': -8,
    'America/Sao_Paulo': -3,
    'America/Buenos_Aires': -3,
    'America/Mexico_City': -6,
    'America/Toronto': -5,
    'Asia/Tokyo': 9,
    'Asia/Seoul': 9,
    'Asia/Shanghai': 8,
    'Asia/Singapore': 8,
    'Asia/Hong_Kong': 8,
    'Asia/Kolkata': 5.5,
    'Asia/Dubai': 4,
    'Asia/Riyadh': 3,
    'Asia/Tehran': 3.5,
    'Asia/Baghdad': 3,
    'Asia/Jakarta': 7,
    'Asia/Bangkok': 7,
    'Asia/Manila': 8,
    'Australia/Sydney': 10,
    'Australia/Melbourne': 10,
    'Africa/Cairo': 2,
    'Africa/Johannesburg': 2,
    'Africa/Nairobi': 3,
    'Africa/Lagos': 1,
}

# Mapping of standard TR names for major countries to display localized country names dynamically
# Note: At runtime we'll fall back to loading full country names from the frontend's CountryService
# which is much cleaner, but we keep countryCode for mapping.

def get_offset(tz_id, lng):
    if tz_id in COMMON_OFFSETS:
        return COMMON_OFFSETS[tz_id]
    # Estimate based on longitude: 15 degrees = 1 hour
    offset = round(lng / 15.0)
    # Check for half-hour timezones if the decimal is close to 0.5
    val = (lng / 15.0)
    decimal = abs(val - int(val))
    if 0.35 <= decimal <= 0.65:
        offset = round(val * 2.0) / 2.0
    return offset

def main():
    print(f"Downloading GeoNames cities dataset from {GEONAMES_URL}...")
    try:
        req = urllib.request.Request(GEONAMES_URL, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            zip_data = response.read()
    except Exception as e:
        print(f"Error downloading cities data: {e}")
        return

    print("Extracting ZIP archive...")
    z = zipfile.ZipFile(io.BytesIO(zip_data))
    filename = "cities15000.txt"
    if filename not in z.namelist():
        print(f"Error: {filename} not found in zip archive.")
        return

    txt_data = z.read(filename).decode('utf-8')
    lines = txt_data.splitlines()
    print(f"Found {len(lines)} cities in dataset. Parsing...")

    parsed_cities = []
    
    for line in lines:
        if not line:
            continue
        parts = line.split('\t')
        if len(parts) < 18:
            continue
        
        name = parts[2] # asciiname
        lat = float(parts[4])
        lng = float(parts[5])
        country_code = parts[8].upper()
        population = int(parts[14])
        timezone_id = parts[17]
        
        # High Density Selection Criteria:
        # - Turkey (TR): Keep ALL cities (full detailing)
        # - Rest of the World: Keep major cities with population > 90,000
        # - Also always keep capitals (represented by PPLC feature code in geonames)
        feature_code = parts[7]
        is_capital = (feature_code == 'PPLC')
        
        if country_code == 'TR' or population > 90000 or is_capital:
            offset = get_offset(timezone_id, lng)
            
            # Simple local translation list for names
            name_tr = name
            # Replace some standard ASCII back to Turkish characters for TR cities
            if country_code == 'TR':
                replacements = {
                    'Istanbul': 'İstanbul',
                    'Izmir': 'İzmir',
                    'Diyarbakir': 'Diyarbakır',
                    'Sanliurfa': 'Şanlıurfa',
                    'Kahramanmaras': 'Kahramanmaraş',
                    'Elazig': 'Elazığ',
                    'Balikesir': 'Balıkesir',
                    'Eskisehir': 'Eskişehir',
                    'Mus': 'Muş',
                    'Tekirdag': 'Tekirdağ',
                    'Usak': 'Uşak',
                    'Corum': 'Çorum',
                    'Gumushane': 'Gümüşhane',
                    'Zonguldak': 'Zonguldak',
                    'Kirikkale': 'Kırıkkale',
                    'Kirsehir': 'Kırşehir',
                    'Kutahya': 'Kütahya',
                    'Bingol': 'Bingöl',
                    'Cankiri': 'Çankırı',
                    'Igdir': 'Iğdır'
                }
                if name in replacements:
                    name_tr = replacements[name]

            parsed_cities.append({
                "name": name,
                "nameTr": name_tr,
                "countryCode": country_code,
                "lat": lat,
                "lng": lng,
                "population": population,
                "timezone": offset
            })

    print(f"Filtered database contains {len(parsed_cities)} cities. Writing to JSON...")
    
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(parsed_cities, f, indent=2, ensure_ascii=False)
        
    print(f"Success! Comprehensive cities database saved to {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
