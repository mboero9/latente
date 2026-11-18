"""2026 official driver headshots found in OpenF1's published driver list.

Snapshot corresponds to OpenF1 /v1/drivers?session_key=latest observed
2026-10-18. Each suffix refers to an explicit media.formula1.com asset
published by OpenF1; no inferred athlete photos or generic stock photos.
OpenF1 live response has priority; this is only an offline fallback.
"""
ROOT = "https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/"
# Exact portrait linked by the official 2026 F1 driver profile (not a
# fallback-image proxy). Official profile:
# https://www.formula1.com/en/drivers/arvid-lindblad
# Do not infer filenames for drivers whose portrait has not been verified.
OFFICIAL_2026_PORTRAIT_OVERRIDES = {
    "lindblad": "https://media.formula1.com/image/upload/c_fill%2Cw_720/q_auto/v1740000001/common/f1/2026/racingbulls/arvlin01/2026racingbullsarvlin01right.webp",
}

# driver number | full name | surname | team | RGB colour | observed URI suffix
_MEDIA = """
1|Lando Norris|Norris|McLaren|F47600|L/LANNOR01_Lando_Norris/lannor01.png.transform/1col/image.png
3|Max Verstappen|Verstappen|Red Bull Racing|4781D7|M/MAXVER01_Max_Verstappen/maxver01.png.transform/1col/image.png
5|Gabriel Bortoleto|Bortoleto|Audi|F50537|G/GABBOR01_Gabriel_Bortoleto/gabbor01.png.transform/1col/image.png
6|Isack Hadjar|Hadjar|Red Bull Racing|4781D7|I/ISAHAD01_Isack_Hadjar/isahad01.png.transform/1col/image.png
10|Pierre Gasly|Gasly|Alpine|00A1E8|P/PIEGAS01_Pierre_Gasly/piegas01.png.transform/1col/image.png
11|Sergio Perez|Perez|Cadillac|909090|S/SERPER01_Sergio_Perez/serper01.png.transform/1col/image.png
12|Kimi Antonelli|Antonelli|Mercedes|00D7B6|K/ANDANT01_Kimi_Antonelli/andant01.png.transform/1col/image.png
14|Fernando Alonso|Alonso|Aston Martin|229971|F/FERALO01_Fernando_Alonso/feralo01.png.transform/1col/image.png
16|Charles Leclerc|Leclerc|Ferrari|ED1131|C/CHALEC01_Charles_Leclerc/chalec01.png.transform/1col/image.png
18|Lance Stroll|Stroll|Aston Martin|229971|L/LANSTR01_Lance_Stroll/lanstr01.png.transform/1col/image.png
23|Alexander Albon|Albon|Williams|1868DB|A/ALEALB01_Alexander_Albon/alealb01.png.transform/1col/image.png
27|Nico Hulkenberg|Hulkenberg|Audi|F50537|N/NICHUL01_Nico_Hulkenberg/nichul01.png.transform/1col/image.png
30|Liam Lawson|Lawson|Racing Bulls|6C98FF|L/LIALAW01_Liam_Lawson/lialaw01.png.transform/1col/image.png
31|Esteban Ocon|Ocon|Haas F1 Team|9C9FA2|E/ESTOCO01_Esteban_Ocon/estoco01.png.transform/1col/image.png
41|Arvid Lindblad|Lindblad|Racing Bulls|6C98FF|A/ARVLIN01_Arvid_Lindblad/arvlin01.png.transform/1col/image.png
43|Franco Colapinto|Colapinto|Alpine|00A1E8|F/FRACOL01_Franco_Colapinto/fracol01.png.transform/1col/image.png
44|Lewis Hamilton|Hamilton|Ferrari|ED1131|L/LEWHAM01_Lewis_Hamilton/lewham01.png.transform/1col/image.png
55|Carlos Sainz|Sainz|Williams|1868DB|C/CARSAI01_Carlos_Sainz/carsai01.png.transform/1col/image.png
63|George Russell|Russell|Mercedes|00D7B6|G/GEORUS01_George_Russell/georus01.png.transform/1col/image.png
77|Valtteri Bottas|Bottas|Cadillac|909090|V/VALBOT01_Valtteri_Bottas/valbot01.png.transform/1col/image.png
81|Oscar Piastri|Piastri|McLaren|F47600|O/OSCPIA01_Oscar_Piastri/oscpia01.png.transform/1col/image.png
87|Oliver Bearman|Bearman|Haas F1 Team|9C9FA2|O/OLIBEA01_Oliver_Bearman/olibea01.png.transform/1col/image.png
"""

def saved_2026_media():
    result=[]
    for line in _MEDIA.splitlines():
        if not line.strip():
            continue
        number,name,last,team,colour,suffix=line.split("|")
        result.append({"driver_number":int(number),"full_name":name,
                       "last_name":last,"team_name":team,
                       "team_colour":colour,
                       "headshot_url":OFFICIAL_2026_PORTRAIT_OVERRIDES.get(
                           last.lower(), ROOT+suffix),
                       "source":"OpenF1 2026 driver list, verified snapshot"})
    return result
