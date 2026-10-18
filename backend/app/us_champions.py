"""Historical NBA and NFL title winners with explicit year semantics.

NBA uses FINAL year, NFL uses SEASON year (Super Bowl held in year+1).
2026 NBA Finals: Knicks vs Spurs, NBA.com official archive.
2025 NFL season / 2026 Super Bowl LX: Seattle Seahawks, NFL.com.
Prior titles cross-checked with NBA championship history and NFL records.
No point totals, MVPs or logos guessed from old franchise names.
"""
NBA_FINAL_WINNERS={
    2026:"New York Knicks",2025:"Oklahoma City Thunder",
    2024:"Boston Celtics",2023:"Denver Nuggets",
    2022:"Golden State Warriors",2021:"Milwaukee Bucks",
    2020:"Los Angeles Lakers",2019:"Toronto Raptors",
    2018:"Golden State Warriors",2017:"Golden State Warriors",
    2016:"Cleveland Cavaliers",2015:"Golden State Warriors",
    2014:"San Antonio Spurs",2013:"Miami Heat",2012:"Miami Heat",
    2011:"Dallas Mavericks",2010:"Los Angeles Lakers",
    2009:"Los Angeles Lakers",2008:"Boston Celtics",
    2007:"San Antonio Spurs",2006:"Miami Heat",
    2005:"San Antonio Spurs",2004:"Detroit Pistons",
    2003:"San Antonio Spurs",2002:"Los Angeles Lakers",
    2001:"Los Angeles Lakers",2000:"Los Angeles Lakers",
}
NFL_SEASON_WINNERS={
    2025:"Seattle Seahawks",2024:"Philadelphia Eagles",
    2023:"Kansas City Chiefs",2022:"Kansas City Chiefs",
    2021:"Los Angeles Rams",2020:"Tampa Bay Buccaneers",
    2019:"Kansas City Chiefs",2018:"New England Patriots",
    2017:"Philadelphia Eagles",2016:"New England Patriots",
    2015:"Denver Broncos",2014:"New England Patriots",
    2013:"Seattle Seahawks",2012:"Baltimore Ravens",
    2011:"New York Giants",2010:"Green Bay Packers",
    2009:"New Orleans Saints",2008:"Pittsburgh Steelers",
    2007:"New York Giants",2006:"Indianapolis Colts",
    2005:"Pittsburgh Steelers",2004:"New England Patriots",
    2003:"New England Patriots",2002:"Tampa Bay Buccaneers",
    2001:"New England Patriots",2000:"Baltimore Ravens",
}
SOURCE={
    "nba":"https://www.nba.com/news/history-nba-champions",
    "nfl":"https://www.nfl.com/super-bowl/",
}
def champions(sport,limit=None):
    if sport not in ("nba","nfl"):
        raise ValueError("Unsupported title archive")
    indexed=NBA_FINAL_WINNERS if sport=="nba" else NFL_SEASON_WINNERS
    rows=[{"year":year,"team":team,
           "label":f"{year-1}–{str(year)[-2:]}" if sport=="nba"
                   else f"Temporada {year} · Super Bowl {year+1}"}
          for year,team in sorted(indexed.items(),reverse=True)]
    if limit is not None:
        rows=rows[:limit]
    return {"available":bool(rows),"sport":sport,"rows":rows,
            "year_semantics":"final_year" if sport=="nba" else "season_year",
            "through":rows[0]["year"] if rows else None,
            "source":SOURCE[sport],
            "message":"Archivo confirmado desde el año 2000; no es la historia completa"}
