"""Historias ganadoras contrastadas por competición, nunca temporadas en curso.

No mezclar año de final (NHL, MLB, WNBA) con el año de una temporada
transanual, ni presentar un mundial de selecciones como liga de clubes.
Última revisión editorial: 9 de noviembre de 2026.
"""
DATA={
"mlb":{"title":"World Series · MLB","source":"https://www.mlb.com/postseason/history/world-series",
"rows":[(2026,"Milwaukee Brewers"),(2025,"Los Angeles Dodgers"),(2024,"Los Angeles Dodgers"),
(2023,"Texas Rangers"),(2022,"Houston Astros"),(2021,"Atlanta Braves"),
(2020,"Los Angeles Dodgers"),(2019,"Washington Nationals"),
(2018,"Boston Red Sox"),(2017,"Houston Astros"),(2016,"Chicago Cubs"),
(2015,"Kansas City Royals"),(2014,"San Francisco Giants"),
(2013,"Boston Red Sox")]},
"nhl":{"title":"Stanley Cup · NHL","source":"https://www.nhl.com/news/topic/nhl-awards/nhl-stanley-cup-champions-winners-complete-list-287705398",
"rows":[(2026,"Carolina Hurricanes"),(2025,"Florida Panthers"),
(2024,"Florida Panthers"),(2023,"Vegas Golden Knights"),
(2022,"Colorado Avalanche"),(2021,"Tampa Bay Lightning"),
(2020,"Tampa Bay Lightning")]},
"wnba":{"title":"Finales WNBA","source":"https://www.wnba.com/all-time-wnba-champions",
"rows":[(2025,"Las Vegas Aces"),(2024,"New York Liberty"),
(2023,"Las Vegas Aces"),(2022,"Las Vegas Aces"),
(2021,"Chicago Sky"),(2020,"Seattle Storm"),
(2019,"Washington Mystics"),(2018,"Seattle Storm"),
(2017,"Minnesota Lynx"),(2016,"Los Angeles Sparks"),
(2015,"Minnesota Lynx"),(2014,"Phoenix Mercury"),
(2013,"Minnesota Lynx"),(2012,"Indiana Fever"),(2011,"Minnesota Lynx"),
(2010,"Seattle Storm"),(2009,"Phoenix Mercury"),
(2008,"Detroit Shock"),(2007,"Phoenix Mercury"),
(2006,"Detroit Shock"),(2005,"Sacramento Monarchs"),
(2004,"Seattle Storm"),(2003,"Detroit Shock"),
(2002,"Los Angeles Sparks"),(2001,"Los Angeles Sparks"),
(2000,"Houston Comets"),(1999,"Houston Comets"),
(1998,"Houston Comets"),(1997,"Houston Comets")]},
"cricket":{"title":"Mundial T20 masculino · ICC",
"source":"https://www.icc-cricket.com/tournaments/mens-t20-world-cup-2026/news/all-records-broken-at-the-icc-men-s-t20-world-cup-2026",
"rows":[(2026,"India"),(2024,"India"),(2022,"Inglaterra"),
(2021,"Australia"),(2016,"Indias Occidentales"),
(2014,"Sri Lanka"),(2012,"Indias Occidentales"),
(2010,"Inglaterra"),(2009,"Pakistán"),(2007,"India")]},
"handball":{"title":"Mundial masculino · IHF","source":"https://www.ihf.info/competitions/men/308/30th-ihf-mens-handball-world-championship-/263667/history",
"rows":[(2025,"Dinamarca"),(2023,"Dinamarca"),(2021,"Dinamarca"),
(2019,"Dinamarca"),(2017,"Francia"),(2015,"Francia"),
(2013,"España"),(2011,"Francia"),(2009,"Francia"),
(2007,"Alemania")]},
"volleyball":{"title":"Mundial masculino · FIVB",
"source":"https://en.volleyballworld.com/volleyball/competitions/men-world-championship/news/italy-beat-bulgaria-to-triumph-with-second-consecutive-and-fifth-overall-world-title",
"rows":[(2025,"Italia"),(2022,"Italia"),(2018,"Polonia"),
(2014,"Polonia"),(2010,"Brasil"),(2006,"Brasil"),
(2002,"Brasil"),(1998,"Italia"),(1994,"Italia"),(1990,"Italia")]}
}
def historical_champions(sport):
    if sport not in DATA:
        raise ValueError("Deporte inválido")
    base=DATA[sport]
    return {"available":True,"sport":sport,"competition":base["title"],
            "rows":[{"year":year,"team":name} for year,name in base["rows"]],
            "through":base["rows"][0][0],"source":base["source"],
            "scope":"Campeones de esta competición, no de todas las ligas del deporte.",
            "note":"Solo ediciones concluidas y verificadas editorialmente."}
