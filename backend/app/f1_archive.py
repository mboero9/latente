"""Verified final Formula One titles, 1950–2026, maintained as a fallback.

Historic facts cross-checked against https://www.f1index.com/history and
https://whenstherace.com/f1-world-champions/ (F1DB CC BY 4.0).
2026 champions confirmed by Formula1.com after official title clinches:
https://www.formula1.com/en/results/2026/drivers
https://www.formula1.com/en/results/2026/team
This archive is not live race data.
Points/wins are not guessed from a title list. Jolpica provides them when
available. Constructors' championship only exists from 1958.
"""
# season | driver champion | nationality | driver's title-winning team
# | official constructors' champion
LAST_VERIFIED_SEASON = 2026
_ARCHIVE = """
2026|Kimi Antonelli|Italian|Mercedes|Mercedes
2025|Lando Norris|British|McLaren|McLaren
2024|Max Verstappen|Dutch|Red Bull|McLaren
2023|Max Verstappen|Dutch|Red Bull|Red Bull
2022|Max Verstappen|Dutch|Red Bull|Red Bull
2021|Max Verstappen|Dutch|Red Bull|Mercedes
2020|Lewis Hamilton|British|Mercedes|Mercedes
2019|Lewis Hamilton|British|Mercedes|Mercedes
2018|Lewis Hamilton|British|Mercedes|Mercedes
2017|Lewis Hamilton|British|Mercedes|Mercedes
2016|Nico Rosberg|German|Mercedes|Mercedes
2015|Lewis Hamilton|British|Mercedes|Mercedes
2014|Lewis Hamilton|British|Mercedes|Mercedes
2013|Sebastian Vettel|German|Red Bull|Red Bull
2012|Sebastian Vettel|German|Red Bull|Red Bull
2011|Sebastian Vettel|German|Red Bull|Red Bull
2010|Sebastian Vettel|German|Red Bull|Red Bull
2009|Jenson Button|British|Brawn|Brawn
2008|Lewis Hamilton|British|McLaren|Ferrari
2007|Kimi Räikkönen|Finnish|Ferrari|Ferrari
2006|Fernando Alonso|Spanish|Renault|Renault
2005|Fernando Alonso|Spanish|Renault|Renault
2004|Michael Schumacher|German|Ferrari|Ferrari
2003|Michael Schumacher|German|Ferrari|Ferrari
2002|Michael Schumacher|German|Ferrari|Ferrari
2001|Michael Schumacher|German|Ferrari|Ferrari
2000|Michael Schumacher|German|Ferrari|Ferrari
1999|Mika Häkkinen|Finnish|McLaren|Ferrari
1998|Mika Häkkinen|Finnish|McLaren|McLaren
1997|Jacques Villeneuve|Canadian|Williams|Williams
1996|Damon Hill|British|Williams|Williams
1995|Michael Schumacher|German|Benetton|Benetton
1994|Michael Schumacher|German|Benetton|Williams
1993|Alain Prost|French|Williams|Williams
1992|Nigel Mansell|British|Williams|Williams
1991|Ayrton Senna|Brazilian|McLaren|McLaren
1990|Ayrton Senna|Brazilian|McLaren|McLaren
1989|Alain Prost|French|McLaren|McLaren
1988|Ayrton Senna|Brazilian|McLaren|McLaren
1987|Nelson Piquet|Brazilian|Williams|Williams
1986|Alain Prost|French|McLaren|Williams
1985|Alain Prost|French|McLaren|McLaren
1984|Niki Lauda|Austrian|McLaren|McLaren
1983|Nelson Piquet|Brazilian|Brabham|Ferrari
1982|Keke Rosberg|Finnish|Williams|Ferrari
1981|Nelson Piquet|Brazilian|Brabham|Williams
1980|Alan Jones|Australian|Williams|Williams
1979|Jody Scheckter|South African|Ferrari|Ferrari
1978|Mario Andretti|American|Lotus|Lotus
1977|Niki Lauda|Austrian|Ferrari|Ferrari
1976|James Hunt|British|McLaren|Ferrari
1975|Niki Lauda|Austrian|Ferrari|Ferrari
1974|Emerson Fittipaldi|Brazilian|McLaren|McLaren
1973|Jackie Stewart|British|Tyrrell|Lotus
1972|Emerson Fittipaldi|Brazilian|Lotus|Lotus
1971|Jackie Stewart|British|Tyrrell|Tyrrell
1970|Jochen Rindt|Austrian|Lotus|Lotus
1969|Jackie Stewart|British|Matra|Matra
1968|Graham Hill|British|Lotus|Lotus
1967|Denny Hulme|New Zealander|Brabham|Brabham
1966|Jack Brabham|Australian|Brabham|Brabham
1965|Jim Clark|British|Lotus|Lotus
1964|John Surtees|British|Ferrari|Ferrari
1963|Jim Clark|British|Lotus|Lotus
1962|Graham Hill|British|BRM|BRM
1961|Phil Hill|American|Ferrari|Ferrari
1960|Jack Brabham|Australian|Cooper|Cooper
1959|Jack Brabham|Australian|Cooper|Cooper
1958|Mike Hawthorn|British|Ferrari|Vanwall
1957|Juan Manuel Fangio|Argentine|Maserati|-
1956|Juan Manuel Fangio|Argentine|Ferrari|-
1955|Juan Manuel Fangio|Argentine|Mercedes|-
1954|Juan Manuel Fangio|Argentine|Maserati / Mercedes|-
1953|Alberto Ascari|Italian|Ferrari|-
1952|Alberto Ascari|Italian|Ferrari|-
1951|Juan Manuel Fangio|Argentine|Alfa Romeo|-
1950|Giuseppe Farina|Italian|Alfa Romeo|-
"""
# 1954 Fangio competed for Maserati and Mercedes, as documented in F1 records.

# FIA constructor nationalities; team origin is not always the factory location.
# The source history spans different eras and uses historical team names.
# Never derive a constructor's country from the winning driver's nationality.
CONSTRUCTOR_NATIONALITIES = {
    "Ferrari": "Italian",
    "McLaren": "British",
    "Williams": "British",
    "Mercedes": "German",
    "Red Bull": "Austrian",
    "Brawn": "British",
    "Renault": "French",
    "Benetton": "British",
    "Brabham": "British",
    "Lotus": "British",
    "Tyrrell": "British",
    "Matra": "French",
    "Cooper": "British",
    "BRM": "British",
    "Vanwall": "British",
}


def archive_champions(end_year):
    lines=[line.strip().split("|") for line in _ARCHIVE.splitlines() if line.strip()]
    drivers=[]
    constructors=[]
    for year,name,country,team,constructor in lines:
        y=int(year)
        if y>end_year:
            continue
        drivers.append({"year":y,"name":name,"nationality":country,
                        "team":team,"points":None,"wins":None})
        if y>=1958 and constructor!="-":
            constructors.append({"year":y,"name":constructor,
                                 "nationality":CONSTRUCTOR_NATIONALITIES.get(constructor),"team":None,
                                 "points":None,"wins":None})
    return {"drivers":drivers,"constructors":constructors,
            "through":max((item["year"] for item in drivers),default=None)}
