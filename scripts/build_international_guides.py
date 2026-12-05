#!/usr/bin/env python3
"""Build Latente's English (US leagues) and Portuguese (Brazil/Portugal) guides.

The pages are static, crawlable HTML that reuse editorial.css, the 3D Latente
wordmark and original hero art from scripts/build_guide_heroes.py. They contain
no league or club marks and state that Latente is independent.

Usage: python scripts/build_international_guides.py
"""
from __future__ import annotations

import html
import json
from pathlib import Path
from urllib.parse import quote

PUBLIC = Path(__file__).resolve().parents[1] / "frontend/public"
SITE = "https://latente.ar"

UI = {
    "en": {
        "lang": "en", "locale": "en", "eyebrow": "US SPORTS GUIDE · LATENTE",
        "live_h2": "Check live data on Latente",
        "live_p": ("This guide explains how the competition works. Scores, schedules and "
                   "standings are on Latente's data pages, which depend on our providers' updates."),
        "facts_caption": "Season at a glance", "share": "Share this guide:",
        "faq": "Frequently asked questions",
        "back": "← All sports guides", "hub": "/en/guides.html",
        "method": "How we source data", "method_href": "/en/metodologia.html",
        "footer": ('<footer><a href="/">Match results</a><a href="/en/guides.html">Sports guides</a>'
                   '<a href="/en/sobre-latente.html">About Latente</a><a href="/en/metodologia.html">'
                   'Sources and methodology</a><a href="/en/publicidad.html">Advertising</a>'
                   '<a href="/en/privacidad.html">Privacy</a><p>© 2026 Latente. Independent sports '
                   'website.</p></footer>'),
        "share_text": "{name} guide on Latente",
        "board_h2": "Live on Latente", "board_fallback": "Scores and schedules from Latente's data providers appear here.",
        "board_note": "Live data and headlines come from Latente's data providers and publisher feeds; they can be delayed. Headlines link to the original publisher.",
        "marks_note": "Competition logos and club crests are trademarks of their owners and appear only to identify them; Latente is not affiliated with them.",
        "logo_alt": "{name} logo",
        "m": {"recent": "Latest results", "upcoming": "Coming up", "standings": "Standings", "news": "Latest headlines"},
    },
    "pt-BR": {
        "lang": "pt-BR", "locale": "pt-BR", "eyebrow": "GUIA DE COMPETIÇÕES · LATENTE",
        "live_h2": "Consulte os dados no Latente",
        "live_p": ("Este guia explica como funciona a competição. Resultados, tabela e "
                   "artilharia ficam nas páginas de dados do Latente, que dependem das "
                   "atualizações dos nossos fornecedores."),
        "facts_caption": "Resumo da temporada", "share": "Compartilhe este guia:",
        "faq": "Perguntas frequentes",
        "back": "← Todos os guias", "hub": "/pt/guias.html",
        "method": "Como obtemos os dados", "method_href": "/pt/metodologia.html",
        "footer": ('<footer><a href="/">Jogos e resultados</a><a href="/pt/guias.html">Guias '
                   'esportivos</a><a href="/pt/sobre-latente.html">Sobre o Latente</a>'
                   '<a href="/pt/metodologia.html">Fontes e metodologia</a><a href="/pt/publicidad.html">'
                   'Publicidade</a><a href="/pt/privacidad.html">Privacidade</a><p>© 2026 Latente. '
                   'Site esportivo independente.</p></footer>'),
        "share_text": "Guia de {name} no Latente",
        "board_h2": "Ao vivo no Latente", "board_fallback": "Os resultados e jogos dos nossos fornecedores aparecem aqui.",
        "board_note": "Os dados ao vivo e as manchetes vêm dos fornecedores do Latente e dos feeds dos veículos; podem ter atraso. As manchetes levam ao site original.",
        "marks_note": "Os logotipos das competições e os escudos dos clubes são marcas de seus titulares e aparecem só para identificá-los; o Latente não tem vínculo com eles.",
        "logo_alt": "Logotipo: {name}",
        "m": {"recent": "Últimos resultados", "upcoming": "Próximos jogos", "standings": "Classificação", "news": "Últimas notícias"},
    },
    "pt-PT": {
        "lang": "pt-PT", "locale": "pt-PT", "eyebrow": "GUIA DE COMPETIÇÕES · LATENTE",
        "live_h2": "Consulte os dados no Latente",
        "live_p": ("Este guia explica como funciona a competição. Resultados, classificação e "
                   "melhores marcadores estão nas páginas de dados do Latente, que dependem das "
                   "atualizações dos nossos fornecedores."),
        "facts_caption": "A época em resumo", "share": "Partilhe este guia:",
        "faq": "Perguntas frequentes",
        "back": "← Todos os guias", "hub": "/pt/guias.html",
        "method": "Como obtemos os dados", "method_href": "/pt/metodologia.html",
        "footer": ('<footer><a href="/">Jogos e resultados</a><a href="/pt/guias.html">Guias '
                   'esportivos</a><a href="/pt/sobre-latente.html">Sobre o Latente</a>'
                   '<a href="/pt/metodologia.html">Fontes e metodologia</a><a href="/pt/publicidad.html">'
                   'Publicidade</a><a href="/pt/privacidad.html">Privacidade</a><p>© 2026 Latente. '
                   'Site desportivo independente.</p></footer>'),
        "share_text": "Guia da {name} no Latente",
        "board_h2": "Ao vivo no Latente", "board_fallback": "Os resultados e jogos dos nossos fornecedores aparecem aqui.",
        "board_note": "Os dados ao vivo e as manchetes vêm dos fornecedores do Latente e dos feeds dos meios; podem ter atraso. As manchetes levam ao site original.",
        "marks_note": "Os logótipos das competições e os emblemas dos clubes são marcas dos respetivos titulares e surgem apenas para os identificar; o Latente não tem ligação a eles.",
        "logo_alt": "Logótipo: {name}",
        "m": {"recent": "Últimos resultados", "upcoming": "Próximos jogos", "standings": "Classificação", "news": "Últimas notícias"},
    },
}

GUIDES = [
    # ------------------------------------------------------------------ EN
    {
        "path": "en/nba.html", "live": {"us": "nba", "news": "nba", "news_sources": ["ESPN", "The Athletic"]}, "chips": ["30 teams", "82 games", "Play-in + playoffs"], "ui": "en", "name": "NBA", "hero": "basketball-3d.svg",
        "hero_alt": "Original 3D basketball illustration in Latente's blue style",
        "title": "NBA standings, schedule and scores explained | Latente",
        "description": ("Independent NBA guide: how the 82-game season, conferences, play-in and "
                        "playoffs work, and how to read the standings. Follow scores on Latente."),
        "h1": "NBA: how to follow the season, standings and playoffs",
        "intro": ("The NBA regular season runs from October to April and is followed by the play-in "
                  "tournament and the playoffs, which end with the Finals in June. Thirty teams play "
                  "82 games each, so the standings change almost every night. This guide explains "
                  "how to read them; live scores and schedules are on Latente's NBA page."),
        "actions": [("NBA scores and schedule ↗", "/#/sport/nba")],
        "facts": [("Teams", "30: 15 in the Eastern Conference and 15 in the Western Conference"),
                  ("Regular season", "82 games per team, from October to April"),
                  ("Postseason", "Play-in for seeds 7 to 10, then a 16-team playoff with best-of-seven series"),
                  ("Standings", "Win–loss record, winning percentage and games behind")],
        "sections": [
            ("How the season is organized",
             ["Each conference is split into three divisions of five teams, but playoff seeding is "
              "decided by the conference standings, not by division titles. Every team faces every "
              "other team at least twice, home and away, and plays its own division and conference "
              "more often.",
              "Early in the season the NBA Cup adds group-stage games in November and a knockout "
              "round in December. Every Cup game except the championship game also counts in the "
              "regular-season record, so those nights matter for the standings too."]),
            ("Reading the standings",
             ["Teams are ranked by winning percentage: wins divided by games played. Because teams "
              "do not always have the same number of games, the games-behind column (GB) is the "
              "quickest way to compare them: add the difference in wins to the difference in "
              "losses with the leader and divide by two.",
              "The last-ten and streak columns show current form. When two teams finish level, the "
              "first tiebreaker is usually their head-to-head record during the season."]),
            ("Play-in and playoffs",
             ["The top six teams in each conference go straight to the playoffs. Teams seeded seventh "
              "to tenth enter the play-in: the winner of 7 vs. 8 takes the seventh seed, the loser "
              "meets the winner of 9 vs. 10 for the eighth seed.",
              "The playoffs have four rounds, all best-of-seven: first round, conference semifinals, "
              "conference finals and the NBA Finals. The team with the better regular-season record "
              "has home-court advantage in each series."]),
            ("Coverage on Latente",
             ["Latente shows scores, schedules, standings and box scores when our providers confirm "
              "them. A game can appear as delayed while a source refreshes; that is not a final "
              "result. Times are shown in your selected time zone."]),
        ],
        "faq": [
            ("Is Latente an official NBA website?",
             "No. Latente is an independent sports-data site and is not affiliated with the NBA or "
             "its teams. League and team names belong to their respective owners."),
            ("Why can a team with more wins be lower in the table?",
             "Rankings use winning percentage. A 20–10 team (.667) sits below a 19–8 team (.704) "
             "even though it has one more win, because it has also lost more games."),
        ],
    },
    {
        "path": "en/wnba.html", "live": {"us": "wnba", "news": "wnba", "news_sources": ["ESPN", "The Athletic"]}, "chips": ["15 teams", "44 games", "Top 8 make the playoffs"], "ui": "en", "name": "WNBA", "hero": "basketball-3d.svg",
        "hero_alt": "Original 3D basketball illustration in Latente's blue style",
        "title": "WNBA standings, schedule and playoffs explained | Latente",
        "description": ("Independent WNBA guide: 15 teams, the 44-game season, the Commissioner's Cup "
                        "and the playoff format explained. Follow scores on Latente."),
        "h1": "WNBA: how the season, standings and playoffs work",
        "intro": ("The WNBA plays a summer season, from May to September, with the playoffs and the "
                  "Finals in the fall. The 2026 season, the league's 30th, grew to 15 teams with the "
                  "arrival of the Toronto Tempo and the Portland Fire, the league's first Canadian "
                  "franchise and a returning market. This guide explains the format and the table."),
        "actions": [("WNBA scores and schedule ↗", "/#/sport/wnba")],
        "facts": [("Teams", "15 in 2026: 7 in the Eastern Conference and 8 in the Western Conference"),
                  ("Regular season", "44 games per team in 2026, 22 at home and 22 on the road"),
                  ("In-season cup", "Commissioner's Cup games in June; all but the final count in the standings"),
                  ("Postseason", "The eight best records qualify, regardless of conference")],
        "sections": [
            ("How the season is organized",
             ["In 2026 the regular season ran from May 8 to September 24, with a break in September "
              "for the FIBA Women's Basketball World Cup. Teams meet conference rivals more often, "
              "and every team visits and hosts most of the league during the year.",
              "In June, a 17-day window is reserved for Commissioner's Cup games. The conference "
              "teams with the best Cup records meet in a title game; every other Cup game also counts "
              "in the regular-season record."]),
            ("Reading the standings",
             ["As in the NBA, teams are ranked by winning percentage, and the games-behind column "
              "compares teams that have played a different number of games. With only 44 games, a "
              "two-game losing streak can move a team several places, so check the remaining "
              "schedule as well as the current position."]),
            ("Playoffs",
             ["Playoff seeding uses the overall table rather than conference standings: the eight "
              "teams with the best records qualify and are seeded one to eight. In recent seasons "
              "the first round has been best-of-three, the semifinals best-of-five and the WNBA "
              "Finals best-of-seven."]),
            ("Coverage on Latente",
             ["Latente lists scores, schedules and standings when our providers publish them. "
              "Off-season dates and future formats depend on the league's collective bargaining "
              "agreement, so we only show schedules once they are confirmed."]),
        ],
        "faq": [
            ("Is Latente affiliated with the WNBA?",
             "No. Latente is an independent sports-data site. League and team names belong to "
             "their respective owners."),
            ("Do conference standings decide the playoffs?",
             "No. The WNBA seeds its playoffs by overall record, so two teams from the same "
             "conference can meet in any round."),
        ],
    },
    {
        "path": "en/nfl.html", "live": {"us": "nfl", "news": "nfl", "news_sources": ["ESPN", "Sky Sports", "The Athletic"]}, "chips": ["32 teams", "17 games, 18 weeks", "14-team playoffs"], "ui": "en", "name": "NFL", "hero": "american-football-3d.svg",
        "hero_alt": "Original 3D American football illustration in Latente's blue style",
        "title": "NFL standings, schedule and playoff picture explained | Latente",
        "description": ("Independent NFL guide: 32 teams, the 17-game, 18-week season, divisions, "
                        "wild cards and the road to the Super Bowl. Follow scores on Latente."),
        "h1": "NFL: how the season, standings and playoffs work",
        "intro": ("The 2026 NFL regular season started on September 9 and finishes with Week 18 on "
                  "January 9 and 10, 2027. Each of the 32 teams plays 17 games in 18 weeks, so every "
                  "result weighs heavily. Super Bowl LXI is scheduled for February 14, 2027, at SoFi "
                  "Stadium in Inglewood, California."),
        "actions": [("NFL scores and schedule ↗", "/#/sport/nfl")],
        "facts": [("Teams", "32: 16 in the AFC and 16 in the NFC, in four divisions of four"),
                  ("Regular season", "17 games per team over 18 weeks, with one bye week"),
                  ("Postseason", "14 teams, seven per conference, single elimination"),
                  ("Standings", "Win–loss–tie record; a tie counts as half a win in the percentage")],
        "sections": [
            ("How the schedule is built",
             ["Each conference has East, North, South and West divisions. Teams play their three "
              "division rivals twice, and the rest of the schedule follows a rotating formula, so "
              "every team meets every division of the other conference once every four years.",
              "The league also stages regular-season games abroad. In 2026 the international slate "
              "included games in Brazil, Australia, France, Germany, Mexico, Spain and the United "
              "Kingdom."]),
            ("Reading the standings",
             ["Teams are ranked by winning percentage, where a tie counts as half a win and half a "
              "loss. Division and conference records matter because they are among the first "
              "tiebreakers; between division rivals, head-to-head results come first."]),
            ("Playoff format",
             ["In each conference the four division winners take seeds one to four, and the three "
              "best remaining teams enter as wild cards, seeds five to seven. Only the top seed "
              "skips the Wild Card round.",
              "Every playoff game is single elimination: Wild Card round, Divisional round, "
              "Conference Championships and the Super Bowl between the AFC and NFC champions."]),
            ("Coverage on Latente",
             ["Latente shows scores, schedules and standings when our providers confirm them. "
              "Kick-off times for Week 18 are set late in the season, so we update them only once "
              "they are announced."]),
        ],
        "faq": [
            ("Is Latente an official NFL website?",
             "No. Latente is an independent sports-data site and is not affiliated with the NFL or "
             "its teams. League and team names belong to their respective owners."),
            ("Can a division winner have a worse record than a wild card?",
             "Yes. Division winners always receive seeds one to four, even if a wild-card team in "
             "the same conference finishes with more wins."),
        ],
    },
    {
        "path": "en/nhl.html", "live": {"us": "nhl", "news": "nhl", "news_sources": ["The Hockey News", "ESPN", "The Athletic"]}, "chips": ["32 teams", "84 games", "2-1-0 points"], "ui": "en", "name": "NHL", "hero": "hockey-3d.svg",
        "hero_alt": "Original 3D ice hockey stick and puck illustration in Latente's blue style",
        "title": "NHL standings, points system and playoffs explained | Latente",
        "description": ("Independent NHL guide: the new 84-game season, how standings points work, "
                        "wild cards and the Stanley Cup playoffs. Follow scores on Latente."),
        "h1": "NHL: how points, standings and the playoffs work",
        "intro": ("The 2026-27 NHL season is the first with an 84-game schedule, two more games per "
                  "team than the 82-game format used since 1995-96. The regular season started in "
                  "late September, the preseason was shortened to four games, and the Stanley Cup is "
                  "expected to be awarded by mid-June."),
        "actions": [("NHL scores and schedule ↗", "/#/sport/nhl")],
        "facts": [("Teams", "32: Eastern Conference (Atlantic, Metropolitan) and Western Conference (Central, Pacific)"),
                  ("Regular season", "84 games per team from 2026-27"),
                  ("Points", "2 for a win, 1 for a loss in overtime or a shootout, 0 for a regulation loss"),
                  ("Postseason", "16 teams, four best-of-seven rounds")],
        "sections": [
            ("How points work",
             ["Hockey standings are ranked by points rather than winning percentage. A regular-season "
              "game tied after 60 minutes goes to five minutes of three-on-three overtime and then a "
              "shootout; the losing team still earns one point.",
              "Because teams play on different nights, points percentage is the fairest early-season "
              "comparison. The first tiebreaker is regulation wins (RW), which reward teams that win "
              "without needing overtime."]),
            ("Divisions and wild cards",
             ["The top three teams in each of the four divisions qualify for the playoffs. The two "
              "best remaining teams in each conference take the wild-card spots, whatever their "
              "division, so a strong division can send five teams to the postseason."]),
            ("The Stanley Cup playoffs",
             ["Sixteen teams play four rounds, each best-of-seven: the first round, the second round, "
              "the conference finals and the Stanley Cup Final. In the playoffs there are no "
              "shootouts: overtime periods of 20 minutes at five-on-five continue until a goal is "
              "scored."]),
            ("Coverage on Latente",
             ["Latente shows scores, schedules and standings when our providers confirm them. A late "
              "goal or a shootout can take a few minutes to appear; a delayed status is not a "
              "final result."]),
        ],
        "faq": [
            ("Is Latente an official NHL website?",
             "No. Latente is an independent sports-data site and is not affiliated with the NHL or "
             "its clubs. League and team names belong to their respective owners."),
            ("Why do some teams have more points but a lower position?",
             "Early in the season some teams have played more games. Points percentage and games in "
             "hand show who is really ahead."),
        ],
    },
    {
        "path": "en/mlb.html", "live": {"us": "mlb", "news": "mlb", "news_sources": ["ESPN", "MLB", "The Athletic"]}, "chips": ["30 teams", "162 games", "12-team postseason"], "ui": "en", "name": "MLB", "hero": "baseball-3d.svg",
        "hero_alt": "Original 3D baseball illustration in Latente's blue style",
        "title": "MLB standings, schedule and postseason explained | Latente",
        "description": ("Independent MLB guide: 30 teams, the 162-game season, games behind, wild cards "
                        "and the 12-team postseason. Follow scores on Latente."),
        "h1": "MLB: how to read the standings and the postseason",
        "intro": ("Major League Baseball has the longest regular season in North American sport: 162 "
                  "games per team from late March to late September, followed by a 12-team "
                  "postseason in October. Over the winter, teams prepare for spring training, which "
                  "begins in February."),
        "actions": [("MLB scores and schedule ↗", "/#/sport/mlb")],
        "facts": [("Teams", "30: 15 in the American League and 15 in the National League"),
                  ("Divisions", "East, Central and West in each league, five teams each"),
                  ("Regular season", "162 games per team"),
                  ("Postseason", "12 teams: three division winners and three wild cards per league")],
        "sections": [
            ("Reading the standings",
             ["Teams are ranked by winning percentage within each division. The games-behind column "
              "(GB) shows how far a team trails the leader; wild-card standings use the same idea "
              "for the teams chasing the last postseason places.",
              "Late in the season fans follow the magic number: the combination of wins by the "
              "leader and losses by the closest rival needed to clinch a place."]),
            ("Postseason format",
             ["In each league the two best division winners get a bye. The third division winner and "
              "the three wild cards meet in the best-of-three Wild Card Series.",
              "The winners advance to the best-of-five Division Series, then the best-of-seven League "
              "Championship Series. The American League and National League champions meet in the "
              "best-of-seven World Series."]),
            ("Tiebreakers",
             ["Ties for a postseason place are no longer decided by an extra game. Head-to-head "
              "record comes first, followed by other criteria such as intradivision record."]),
            ("Coverage on Latente",
             ["Latente shows scores, schedules and standings when our providers confirm them. "
              "Doubleheaders and weather delays can change start times, so check the game status "
              "before assuming a result is final."]),
        ],
        "faq": [
            ("Is Latente an official MLB website?",
             "No. Latente is an independent sports-data site and is not affiliated with MLB or its "
             "clubs. League and team names belong to their respective owners."),
            ("When does the next season start?",
             "Spring training starts in February and Opening Day is usually in late March. We list "
             "games once the schedule is available from our providers."),
        ],
    },
    {
        "path": "en/mls.html", "live": {"league": 253, "news": "futbol", "news_sources": ["BBC Sport", "Sky Sports"], "news_match": "MLS|Inter Miami|Messi|LAFC|LA Galaxy|Sounders|Whitecaps|Columbus Crew|Nashville SC|Cincinnati"}, "chips": ["30 clubs", "34 matches", "18-team playoffs"], "ui": "en", "name": "MLS", "hero": "soccer-3d.svg",
        "hero_alt": "Original 3D soccer ball illustration in Latente's blue style",
        "title": "MLS table, playoffs and 2027 calendar change explained | Latente",
        "description": ("Independent MLS guide: 30 clubs, the 34-match season, the 18-team MLS Cup "
                        "Playoffs and the 2027 sprint season. Follow scores on Latente."),
        "h1": "MLS: how the table, the playoffs and the new calendar work",
        "intro": ("Major League Soccer has 30 clubs, 15 in each conference. In 2026 every club played "
                  "34 regular-season matches from February 21 to Decision Day on November 7, and the "
                  "season ends with MLS Cup on December 18. In 2027 the league moves toward a "
                  "calendar aligned with the major international leagues."),
        "actions": [("MLS results and fixtures ↗", "/#/league/253"),
                    ("MLS table ↗", "/#/table/253"), ("Top scorers ↗", "/#/scorers/253")],
        "facts": [("Clubs", "30: 15 in the Eastern Conference and 15 in the Western Conference"),
                  ("Regular season", "34 matches: conference rivals twice plus six cross-conference opponents"),
                  ("Points", "3 for a win, 1 for a draw, 0 for a loss"),
                  ("Postseason", "18 clubs, the top nine in each conference")],
        "sections": [
            ("Reading the table",
             ["Each conference has its own table, ranked by points. Because clubs only face six "
              "opponents from the other conference, compare points per match when the number of "
              "games played differs. The club with the best overall record wins the Supporters' "
              "Shield, a trophy separate from MLS Cup."]),
            ("MLS Cup Playoffs",
             ["Seeds one to seven in each conference go straight to Round One, while seeds eight and "
              "nine meet in a single Wild Card match; if it is level after 90 minutes, it goes "
              "straight to penalties.",
              "Round One is a best-of-three series. After that come the conference semifinals, the "
              "conference finals and MLS Cup, all single matches."]),
            ("The 2027 calendar change",
             ["MLS will play a short sprint season from February to May 2027, with 14 matches per club "
              "against conference opponents only. The 2027-28 season then starts in July 2027, "
              "bringing MLS closer to the calendar of the main European leagues."]),
            ("Messi, Inter Miami and coverage on Latente",
             ["Latente follows the league with special attention to Argentine players. Our Spanish "
              "analysis of Messi and Inter Miami links to the same match data. Scores and incidents "
              "appear when our providers confirm them."]),
        ],
        "faq": [
            ("Is Latente an official MLS website?",
             "No. Latente is an independent sports-data site and is not affiliated with MLS or its "
             "clubs. League and club names belong to their respective owners."),
            ("Is the Supporters' Shield the same as MLS Cup?",
             "No. The Supporters' Shield goes to the best regular-season record; MLS Cup is the "
             "playoff final."),
        ],
        "extra_links": [("Messi and Inter Miami (in Spanish)", "/analisis/messi-inter-miami-mls.html")],
    },
    {
        "path": "en/premier-league.html", "eyebrow": "FOOTBALL GUIDE · LATENTE", "live": {"league": 39, "news": "futbol", "news_sources": ["BBC Sport", "Sky Sports"]},
        "chips": ["20 clubs", "38 matchdays", "3 relegated"], "ui": "en", "name": "Premier League",
        "hero": "soccer-3d.svg", "hero_alt": "Original 3D football illustration in Latente's night-stadium style",
        "title": "Premier League table, results and fixtures explained | Latente",
        "description": ("Independent Premier League guide: 20 clubs, 38 matchdays, tiebreakers, European places "
                        "and relegation, with live results, fixtures and the table on Latente."),
        "h1": "Premier League: table, results and how the season works",
        "intro": ("The 2026-27 Premier League has 20 clubs playing 38 matchdays from August to May. Arsenal start "
                  "as defending champions, and Coventry City, Ipswich Town and Hull City return after promotion "
                  "from the Championship, replacing West Ham United, Burnley and Wolverhampton Wanderers."),
        "actions": [("Results and fixtures ↗", "/#/league/39"), ("Premier League table ↗", "/#/table/39"),
                    ("Top scorers ↗", "/#/scorers/39")],
        "facts": [("Clubs", "20"), ("Format", "Every club plays the other 19 home and away: 38 matchdays"),
                  ("Points", "3 for a win, 1 for a draw, 0 for a loss"),
                  ("Relegation", "The bottom three go down to the Championship")],
        "sections": [
            ("Promoted and relegated clubs",
             ["Coventry City won the 2025-26 Championship and are back in the top flight after 25 years. Ipswich "
              "Town finished second, and Hull City went up through the play-offs after finishing sixth.",
              "Every season the bottom three clubs drop to the Championship and are replaced by its top two "
              "and the play-off winner, so three of the 20 clubs change each summer."]),
            ("Reading the table",
             ["Clubs are ranked by points. When they finish level, goal difference decides first, then goals "
              "scored; if they are still level, head-to-head results between them are used.",
              "During winter, cup ties and European nights mean some clubs have games in hand, so compare "
              "matches played as well as points before reading too much into the positions."]),
            ("European places",
             ["The top four usually qualify for the Champions League, and an extra place is possible when "
              "English clubs top UEFA's ranking for the season. The next finishers and the domestic cup winners "
              "go to the Europa League and the Conference League, so the exact cut-off can change in May."]),
            ("Coverage on Latente",
             ["Latente shows results, fixtures, the table and top scorers when our providers confirm them, "
              "with each club's crest next to its name. A delayed status is not a final result."]),
        ],
        "faq": [
            ("Is Latente an official Premier League website?",
             "No. Latente is an independent sports-data site and is not affiliated with the Premier League or "
             "its clubs. Competition and club names belong to their respective owners."),
            ("How many clubs are relegated?",
             "Three: the clubs finishing 18th, 19th and 20th."),
        ],
    },
    {
        "path": "en/champions-league.html", "eyebrow": "FOOTBALL GUIDE · LATENTE", "live": {"league": 2, "news": "futbol", "news_match": "Champions League|UEFA"},
        "chips": ["36 clubs", "8 league-phase games", "Final: 5 June 2027"], "ui": "en", "name": "Champions League",
        "hero": "trophy-3d.svg", "hero_alt": "Original 3D illustration of a generic trophy cup in Latente's night-stadium style",
        "title": "Champions League table, results and format explained | Latente",
        "description": ("Independent Champions League guide: the 36-club league phase, knockout play-offs, key "
                        "dates and the 2027 final in Madrid, with live results and the table."),
        "h1": "Champions League: league phase, knockouts and key dates",
        "intro": ("The 2026-27 Champions League is the competition's 72nd season and the third with a single "
                  "36-club league phase. Paris Saint-Germain are the holders after beating Arsenal on penalties "
                  "in the 2026 final, and this season ends at the Estadio Metropolitano in Madrid on 5 June 2027."),
        "actions": [("Results and fixtures ↗", "/#/league/2"), ("League-phase table ↗", "/#/table/2"),
                    ("Top scorers ↗", "/#/scorers/2")],
        "facts": [("Clubs", "36 in one league phase"), ("League phase", "8 matches per club, 8 September 2026 to 27 January 2027"),
                  ("Knockouts", "Play-offs in February, round of 16 in March"),
                  ("Final", "5 June 2027, Estadio Metropolitano, Madrid")],
        "sections": [
            ("How the league phase works",
             ["Every club plays eight different opponents, four at home and four away, and all 36 share one "
              "table. The top eight go straight to the round of 16; clubs ranked 9th to 24th enter the "
              "knockout play-offs; the bottom 12 are eliminated.",
              "Because no two clubs play the same schedule, goal difference and goals scored often separate "
              "clubs on the same points, and the last matchday is played at the same time."]),
            ("Knockout calendar",
             ["The two-legged knockout play-offs are on 16/17 and 23/24 February 2027, followed by the round of "
              "16 on 9/10 and 16/17 March. The quarter-finals are on 6/7 and 13/14 April, and the semi-finals "
              "on 27/28 April and 4/5 May.",
              "The final at Atlético de Madrid's stadium is a single match on Saturday 5 June 2027."]),
            ("Reading the table",
             ["Look at three lines in the table: 8th place, which separates a direct place in the round of 16 "
              "from the play-offs, and 24th and 25th, which separate the play-offs from elimination."]),
            ("Coverage on Latente",
             ["Latente shows results, fixtures and the league-phase table when our providers confirm them, with "
              "each club's crest next to its name."]),
        ],
        "faq": [
            ("Is Latente an official UEFA website?",
             "No. Latente is an independent sports-data site and is not affiliated with UEFA or the clubs. "
             "Competition and club names belong to their respective owners."),
            ("Do clubs play each other twice in the league phase?",
             "No. Each club faces eight different opponents once, four at home and four away."),
        ],
    },
    {
        "path": "en/europa-league.html", "eyebrow": "FOOTBALL GUIDE · LATENTE", "live": {"league": 3, "news": "futbol", "news_match": "Europa League|UEFA"},
        "chips": ["36 clubs", "8 league-phase games", "Final: 26 May 2027"], "ui": "en", "name": "Europa League",
        "hero": "trophy-3d.svg", "hero_alt": "Original 3D illustration of a generic trophy cup in Latente's night-stadium style",
        "title": "Europa League table, results and format explained | Latente",
        "description": ("Independent Europa League guide: the 36-club league phase, the knockout route and the "
                        "2027 final in Frankfurt, with live results and the table on Latente."),
        "h1": "Europa League: league phase, knockouts and the 2027 final",
        "intro": ("The Europa League uses the same structure as the Champions League: one 36-club league phase, "
                  "knockout play-offs and two-legged ties until a single-match final. Aston Villa won the 2026 "
                  "final, beating Freiburg 3-0 in Istanbul, and the 2027 final is at Stadion Frankfurt on 26 May."),
        "actions": [("Results and fixtures ↗", "/#/league/3"), ("League-phase table ↗", "/#/table/3"),
                    ("Top scorers ↗", "/#/scorers/3")],
        "facts": [("Clubs", "36 in one league phase"), ("League phase", "8 matches per club"),
                  ("Qualification", "Top 8 to the round of 16; 9th to 24th to the knockout play-offs"),
                  ("Final", "26 May 2027, Stadion Frankfurt")],
        "sections": [
            ("How the league phase works",
             ["Each club plays eight different opponents, four at home and four away, and all results go into "
              "a single table. The top eight skip the knockout play-offs, clubs ranked 9th to 24th play them "
              "over two legs, and the bottom 12 are out."]),
            ("Why the Europa League matters",
             ["The winners earn a place in the next season's Champions League league phase, which makes the "
              "competition a second route into Europe's top club tournament."]),
            ("Reading the table",
             ["With eight games per club and different opponents for everyone, points are often tight. Goal "
              "difference and goals scored are the first tools to separate clubs on the same points."]),
            ("Coverage on Latente",
             ["Latente shows results, fixtures and the table when our providers confirm them, with each club's "
              "crest next to its name. A delayed status is not a final result."]),
        ],
        "faq": [
            ("Is Latente an official UEFA website?",
             "No. Latente is an independent sports-data site and is not affiliated with UEFA or the clubs."),
            ("Where is the 2027 final?",
             "At Stadion Frankfurt in Germany, on Wednesday 26 May 2027."),
        ],
    },
    {
        "path": "en/conference-league.html", "eyebrow": "FOOTBALL GUIDE · LATENTE", "live": {"league": 848, "news": "futbol", "news_match": "Conference League|UEFA"},
        "chips": ["36 clubs", "6 league-phase games", "Final: 2 June 2027"], "ui": "en", "name": "Conference League",
        "hero": "trophy-3d.svg", "hero_alt": "Original 3D illustration of a generic trophy cup in Latente's night-stadium style",
        "title": "Conference League table, results and format explained | Latente",
        "description": ("Independent Conference League guide: the 36-club, six-match league phase, knockouts "
                        "and the 2027 final in Istanbul, with live results and the table."),
        "h1": "Conference League: format, table and the 2027 final",
        "intro": ("The Conference League is UEFA's third club competition. Its league phase has 36 clubs, like the "
                  "other two, but each club plays six matches instead of eight. Crystal Palace won the 2026 "
                  "final against Rayo Vallecano, and the 2027 final is at Beşiktaş Stadium in Istanbul on 2 June."),
        "actions": [("Results and fixtures ↗", "/#/league/848"), ("League-phase table ↗", "/#/table/848"),
                    ("Top scorers ↗", "/#/scorers/848")],
        "facts": [("Clubs", "36 in one league phase"), ("League phase", "6 matches per club, three home and three away"),
                  ("Qualification", "Top 8 to the round of 16; 9th to 24th to the knockout play-offs"),
                  ("Final", "2 June 2027, Beşiktaş Stadium, Istanbul")],
        "sections": [
            ("How the league phase works",
             ["Each club plays six different opponents. The single table then works like the other UEFA "
              "competitions: the top eight go to the round of 16, 9th to 24th play the knockout play-offs and "
              "the bottom 12 are eliminated."]),
            ("A route back to Europe",
             ["The winners qualify for the next season's Europa League league phase, unless they already have a "
              "higher place through their domestic league."]),
            ("Reading the table",
             ["With only six matches, one result can move a club many places. Check goal difference and goals "
              "scored, the first ways to separate clubs on the same points."]),
            ("Coverage on Latente",
             ["Latente shows results, fixtures and the table when our providers confirm them, with each club's "
              "crest next to its name."]),
        ],
        "faq": [
            ("Is Latente an official UEFA website?",
             "No. Latente is an independent sports-data site and is not affiliated with UEFA or the clubs."),
            ("Is there extra time in the final?",
             "Yes. If the final is level after 90 minutes, two 15-minute periods of extra time are played, "
             "followed by penalties if needed."),
        ],
    },
    # ------------------------------------------------------------------ PT (Brasil)
    {
        "path": "pt/brasileirao-serie-a.html", "live": {"league": 71, "news": "futbol", "news_sources": ["ge.globo"]}, "chips": ["20 clubes", "38 rodadas", "4 rebaixados"], "ui": "pt-BR", "name": "Série A",
        "hero": "soccer-3d.svg", "hero_alt": "Ilustração 3D original de uma bola de futebol no estilo azul do Latente",
        "title": "Brasileirão Série A: tabela, rodadas e rebaixamento | Latente",
        "description": ("Guia independente da Série A do Brasileirão: 20 clubes, 38 rodadas, critérios "
                        "de desempate, vagas continentais e rebaixamento. Resultados no Latente."),
        "h1": "Brasileirão Série A: como acompanhar a tabela",
        "intro": ("A Série A reúne os 20 principais clubes do país em pontos corridos: todos jogam "
                  "contra todos em turno e returno, em 38 rodadas. Com o novo calendário da CBF, a "
                  "edição de 2026 começou já em janeiro. Este guia explica como ler a tabela e o que "
                  "está em jogo em cada faixa da classificação."),
        "actions": [("Resultados e calendário ↗", "/#/league/71"), ("Tabela de classificação ↗", "/#/table/71"),
                    ("Artilharia ↗", "/#/scorers/71")],
        "facts": [("Clubes", "20"), ("Formato", "Pontos corridos, turno e returno, 38 rodadas"),
                  ("Pontuação", "3 por vitória, 1 por empate, 0 por derrota"),
                  ("Rebaixamento", "Os 4 últimos caem para a Série B")],
        "sections": [
            ("Critérios de desempate",
             ["Quando dois ou mais clubes terminam com os mesmos pontos, a tabela usa, em ordem: "
              "número de vitórias, saldo de gols, gols marcados, confronto direto, menor número de "
              "cartões vermelhos, menor número de cartões amarelos e, por último, sorteio."]),
            ("Libertadores, Sul-Americana e rebaixamento",
             ["As primeiras posições garantem vaga na Libertadores do ano seguinte e as seguintes, na "
              "Sul-Americana. O número exato de vagas pode mudar conforme os campeões da Copa do "
              "Brasil e das competições continentais, por isso a zona de classificação muda ao longo "
              "da temporada.",
              "Do 17.º ao 20.º lugar, os quatro últimos são rebaixados para a Série B."]),
            ("Como ler a tabela durante a rodada",
             ["Com rodadas espalhadas entre a semana e o fim de semana, é comum que alguns clubes "
              "tenham jogos a menos. Compare pontos, jogos disputados e aproveitamento antes de "
              "concluir quem está à frente."]),
            ("Cobertura no Latente",
             ["O Latente mostra resultados, tabela e artilharia quando os fornecedores confirmam os "
              "dados. Se uma fonte demora, o placar pode aparecer como atrasado; isso não representa "
              "um resultado definitivo."]),
        ],
        "faq": [
            ("O Latente é um site oficial do Brasileirão?",
             "Não. O Latente é um site independente de dados esportivos, sem vínculo com a CBF ou com "
             "os clubes. Nomes de competições e clubes pertencem aos seus titulares."),
            ("Por que a zona de Libertadores muda durante o ano?",
             "Porque algumas vagas dependem de quem vence a Copa do Brasil e as competições "
             "continentais. Se um campeão já estiver classificado pela tabela, a vaga passa para o "
             "colocado seguinte."),
        ],
    },
    {
        "path": "pt/brasileirao-serie-b.html", "live": {"league": 72, "news": "futbol", "news_sources": ["ge.globo"]}, "chips": ["20 clubes", "4 sobem", "4 caem"], "ui": "pt-BR", "name": "Série B",
        "hero": "soccer-3d.svg", "hero_alt": "Ilustração 3D original de uma bola de futebol no estilo azul do Latente",
        "title": "Brasileirão Série B: tabela, acesso e rebaixamento | Latente",
        "description": ("Guia independente da Série B do Brasileirão: 20 clubes, 38 rodadas, quatro "
                        "vagas de acesso à Série A e quatro rebaixados. Resultados no Latente."),
        "h1": "Brasileirão Série B: como funciona a briga pelo acesso",
        "intro": ("A Série B é a segunda divisão nacional e uma das competições mais equilibradas do "
                  "país. São 20 clubes em pontos corridos, com turno e returno em 38 rodadas. Os "
                  "quatro primeiros sobem para a Série A, e os quatro últimos caem para a Série C."),
        "actions": [("Resultados e calendário ↗", "/#/league/72"), ("Tabela de classificação ↗", "/#/table/72"),
                    ("Artilharia ↗", "/#/scorers/72")],
        "facts": [("Clubes", "20"), ("Formato", "Pontos corridos, turno e returno, 38 rodadas"),
                  ("Acesso", "Os 4 primeiros sobem para a Série A"),
                  ("Rebaixamento", "Os 4 últimos caem para a Série C")],
        "sections": [
            ("Por que a tabela é tão apertada",
             ["Na Série B, poucos pontos costumam separar o G-4 do meio da tabela, e uma sequência de "
              "três ou quatro rodadas muda completamente a disputa. Por isso vale olhar o "
              "aproveitamento recente e o calendário restante, e não só a posição atual."]),
            ("Critérios de desempate",
             ["Em caso de empate em pontos, a classificação considera o número de vitórias, o saldo "
              "de gols, os gols marcados, o confronto direto e a disciplina (cartões vermelhos e "
              "amarelos), antes de um eventual sorteio."]),
            ("Clubes que sobem e que caem",
             ["Os clubes rebaixados da Série A entram na Série B do ano seguinte, assim como os quatro "
              "que sobem da Série C. Assim, oito dos 20 participantes mudam de uma temporada "
              "para a outra."]),
            ("Cobertura no Latente",
             ["O Latente mostra resultados, tabela e artilharia quando os fornecedores confirmam os "
              "dados. Placar atrasado não significa resultado definitivo; confira o status de cada "
              "jogo."]),
        ],
        "faq": [
            ("O Latente é um site oficial da Série B?",
             "Não. O Latente é um site independente de dados esportivos, sem vínculo com a CBF ou com "
             "os clubes."),
            ("O que é o G-4?",
             "É a zona dos quatro primeiros colocados, que garantem o acesso à Série A."),
        ],
    },
    {
        "path": "pt/brasileirao-serie-c.html", "live": {"league": 75, "news": "futbol", "news_sources": ["ge.globo"]}, "chips": ["24 clubes em 2027", "4 acessos", "Novo formato"], "ui": "pt-BR", "name": "Série C",
        "hero": "soccer-3d.svg", "hero_alt": "Ilustração 3D original de uma bola de futebol no estilo azul do Latente",
        "title": "Brasileirão Série C: formato, acesso e mudanças para 2027 | Latente",
        "description": ("Guia independente da Série C: primeira fase em turno único, quadrangulares de "
                        "acesso, rebaixamento e a ampliação para 24 clubes em 2027."),
        "h1": "Brasileirão Série C: fases, acesso e o novo formato",
        "intro": ("A Série C é a terceira divisão nacional e passa por uma mudança importante. A "
                  "edição de 2026, disputada entre abril e outubro, foi a última com 20 clubes: em "
                  "2027 serão 24 participantes e, a partir de 2028, 28. O Maringá foi o campeão de "
                  "2026."),
        "actions": [("Resultados e calendário ↗", "/#/league/75"), ("Tabela de classificação ↗", "/#/table/75"),
                    ("Artilharia ↗", "/#/scorers/75")],
        "facts": [("Clubes", "20 em 2026; 24 em 2027; 28 a partir de 2028"),
                  ("1ª fase (2026)", "Turno único, 19 rodadas"),
                  ("Acesso", "4 clubes sobem para a Série B"),
                  ("Rebaixamento (2026)", "Os 2 últimos da 1ª fase caem para a Série D")],
        "sections": [
            ("Como foi o formato de 2026",
             ["Na primeira fase, os 20 clubes se enfrentaram uma vez, em 19 rodadas. Os oito melhores "
              "avançaram para dois quadrangulares, com jogos de ida e volta dentro de cada grupo.",
              "Os dois primeiros de cada quadrangular conquistaram o acesso à Série B, e os líderes "
              "dos grupos decidiram o título. Em 2026 subiram Maringá, Ferroviária, Santa Cruz e "
              "Inter de Limeira. O campeão também garante vaga na terceira fase da Copa do Brasil "
              "do ano seguinte."]),
            ("Por que só dois rebaixados",
             ["Para ampliar a competição, a CBF reduziu o rebaixamento a dois clubes em 2026, enquanto "
              "seis equipes subiram da Série D. Assim, a Série C de 2027 terá 24 clubes, mantendo a "
              "lógica de primeira fase em pontos corridos e mata-mata de acesso."]),
            ("O formato a partir de 2028",
             ["Com 28 participantes, a Série C passará a ter dois grupos de 14 clubes, com jogos de "
              "ida e volta, e seis rebaixados para a Série D. O Latente atualizará este guia quando "
              "a CBF publicar o regulamento de cada edição."]),
            ("Cobertura no Latente",
             ["O Latente mostra resultados e tabela quando os fornecedores confirmam os dados. Em "
              "divisões de acesso, a cobertura de estatísticas individuais pode ser mais limitada; "
              "não completamos valores que não estejam confirmados."]),
        ],
        "faq": [
            ("O Latente é um site oficial da Série C?",
             "Não. O Latente é um site independente de dados esportivos, sem vínculo com a CBF ou com "
             "os clubes."),
            ("Quantos clubes sobem para a Série B?",
             "Quatro: os dois primeiros de cada grupo da segunda fase."),
        ],
    },
    # ------------------------------------------------------------------ PT (Portugal)
    {
        "path": "pt/liga-portugal.html", "live": {"league": 94, "news": "futbol", "news_match": "Benfica|Porto|Sporting|Braga|Guimar[aã]es|Liga Portugal|Primeira Liga|Portugu"}, "chips": ["18 equipas", "34 jornadas", "Play-off de manutenção"], "ui": "pt-PT", "name": "Liga Portugal",
        "hero": "soccer-3d.svg", "hero_alt": "Ilustração 3D original de uma bola de futebol no estilo azul do Latente",
        "title": "Liga Portugal: classificação, jornadas e descidas | Latente",
        "description": ("Guia independente da Primeira Liga portuguesa: 18 equipas, 34 jornadas, "
                        "acesso às provas europeias, descidas e play-off de manutenção."),
        "h1": "Liga Portugal: como acompanhar a classificação",
        "intro": ("A Primeira Liga, conhecida como Liga Portugal, reúne 18 equipas que se defrontam a "
                  "duas voltas, num total de 34 jornadas. A classificação final decide o campeão, os "
                  "lugares nas competições europeias, as duas descidas diretas e a equipa que "
                  "disputa o play-off de manutenção."),
        "actions": [("Resultados e calendário ↗", "/#/league/94"), ("Classificação ↗", "/#/table/94"),
                    ("Melhores marcadores ↗", "/#/scorers/94")],
        "facts": [("Equipas", "18"), ("Formato", "Todos contra todos a duas voltas, 34 jornadas"),
                  ("Pontuação", "3 por vitória, 1 por empate, 0 por derrota"),
                  ("Descidas", "17.º e 18.º descem; o 16.º joga o play-off com o 3.º da Liga 2")],
        "sections": [
            ("Competições europeias",
             ["O número de vagas europeias depende do ranking da UEFA de Portugal e de quem vence a "
              "Taça de Portugal. Por isso, o lugar que dá acesso a cada prova pode mudar de uma época "
              "para a outra; consulte sempre a época em curso."]),
            ("Descidas e play-off de manutenção",
             ["Os dois últimos classificados descem diretamente à Liga 2. O 16.º lugar disputa um "
              "play-off a duas mãos com o terceiro classificado da Liga 2: o vencedor fica com o "
              "lugar no escalão principal."]),
            ("Desempate e leitura da classificação",
             ["Em caso de igualdade pontual, o primeiro critério é o confronto direto entre as equipas "
              "empatadas. Durante a época, compare também jogos disputados e diferença de golos, "
              "porque jogos adiados podem alterar a leitura da tabela."]),
            ("Cobertura no Latente",
             ["O Latente mostra resultados, classificação e melhores marcadores quando os fornecedores "
              "confirmam os dados. Um resultado em atraso não representa um resultado final."]),
        ],
        "faq": [
            ("O Latente é um site oficial da Liga Portugal?",
             "Não. O Latente é um site independente de dados desportivos, sem ligação à Liga "
             "Portuguesa de Futebol Profissional nem aos clubes."),
            ("Quantas equipas descem?",
             "Duas descem diretamente; uma terceira pode descer se perder o play-off de manutenção."),
        ],
    },
    {
        "path": "pt/liga-portugal-2.html", "live": {"league": 95, "news": "futbol", "news_match": "Liga 2|Liga Portugal 2|Mar[ií]timo|Torreense|Portugu"}, "chips": ["18 equipas", "2 sobem direto", "Equipas B não sobem"], "ui": "pt-PT", "name": "Liga Portugal 2",
        "hero": "soccer-3d.svg", "hero_alt": "Ilustração 3D original de uma bola de futebol no estilo azul do Latente",
        "title": "Liga Portugal 2: subida, descida e play-offs | Latente",
        "description": ("Guia independente da Liga Portugal 2: 18 equipas, 34 jornadas, duas subidas "
                        "diretas, play-off com a Liga Portugal, equipas B e descidas à Liga 3."),
        "h1": "Liga Portugal 2: como funciona a luta pela subida",
        "intro": ("A Liga Portugal 2 é o segundo escalão do futebol português. As 18 equipas jogam a "
                  "duas voltas, em 34 jornadas, e a tabela decide quem sobe, quem vai aos play-offs e "
                  "quem desce à Liga 3. O Marítimo foi o campeão da época 2025-26."),
        "actions": [("Resultados e calendário ↗", "/#/league/95"), ("Classificação ↗", "/#/table/95"),
                    ("Melhores marcadores ↗", "/#/scorers/95")],
        "facts": [("Equipas", "18"), ("Formato", "Todos contra todos a duas voltas, 34 jornadas"),
                  ("Subida", "1.º e 2.º sobem; o 3.º joga o play-off com o 16.º da Liga Portugal"),
                  ("Descida", "Os 2 últimos descem; o 16.º joga o play-off com a Liga 3")],
        "sections": [
            ("Subida e play-offs",
             ["Os dois primeiros sobem diretamente à Liga Portugal. O terceiro classificado disputa um "
              "play-off a duas mãos com o 16.º do escalão principal.",
              "Na parte de baixo, os dois últimos descem à Liga 3, e o 16.º joga um play-off com uma "
              "equipa da Liga 3 para manter o lugar."]),
            ("As equipas B",
             ["As equipas B de clubes da Liga Portugal podem competir na Liga 2, mas não podem subir "
              "ao escalão principal. Se uma equipa B terminar num lugar de subida, a vaga passa para "
              "o clube seguinte elegível. As equipas B podem, no entanto, descer."]),
            ("Uma época com Europa no segundo escalão",
             ["Em 2026-27, o Torreense disputa a Liga 2 e, ao mesmo tempo, uma competição europeia, "
              "depois de vencer a Taça de Portugal. É um exemplo de como a Taça pode abrir caminho "
              "fora da classificação do campeonato."]),
            ("Cobertura no Latente",
             ["O Latente mostra resultados e classificação quando os fornecedores confirmam os dados. "
              "Em escalões secundários, algumas estatísticas individuais podem não estar disponíveis."]),
        ],
        "faq": [
            ("O Latente é um site oficial da Liga Portugal 2?",
             "Não. O Latente é um site independente de dados desportivos, sem ligação à Liga "
             "Portuguesa de Futebol Profissional nem aos clubes."),
            ("Uma equipa B pode subir?",
             "Não. As equipas B não podem subir à Liga Portugal; a vaga passa para o clube seguinte."),
        ],
    },
]

HUBS = [
    {
        "path": "en/guides.html", "eyebrow": "SPORTS GUIDES · LATENTE", "ui": "en", "art": "basketball-night.svg",
        "title": "Sports guides: Premier League, Champions League, NBA, NFL and more | Latente",
        "description": ("Independent guides to the Premier League, the UEFA competitions and the NBA, NFL, NHL, "
                        "MLB, MLS and WNBA: formats, tables and playoffs, with live data on Latente."),
        "h1": "Sports guides in English",
        "intro": ("Original guides that explain how the Premier League, the three UEFA club competitions and the "
                  "main North American leagues work: the season format, how to read the table and how titles "
                  "are decided. Each guide shows live results and links to the full data on Latente."),
        "sections": [("European football", ["en/premier-league.html", "en/champions-league.html",
                                             "en/europa-league.html", "en/conference-league.html"]),
                     ("US leagues", ["en/nba.html", "en/nfl.html", "en/nhl.html", "en/mlb.html", "en/mls.html",
                                     "en/wnba.html"])],
        "more_h2": "More from Latente",
        "more": [("Football guides (in Spanish)", "/guias-de-futbol.html"),
                 ("Guias em português", "/pt/guias.html"),
                 ("Sources and methodology", "/en/metodologia.html"),
                 ("About Latente", "/en/sobre-latente.html")],
        "note": ("Latente is an independent sports-data website and is not affiliated with any "
                 "league or team. League and team names belong to their respective owners."),
    },
    {
        "path": "pt/guias.html", "ui": "pt-BR", "art": "soccer-night.svg",
        "title": "Guias de futebol do Brasil e de Portugal | Latente",
        "description": ("Guias independentes do Brasileirão Séries A, B e C, da Liga Portugal e da "
                        "Liga Portugal 2: formatos, tabela, acesso e rebaixamento."),
        "h1": "Guias de futebol: Brasil e Portugal",
        "intro": ("Guias originais que explicam o formato de cada competição, como ler a tabela e "
                  "como funcionam o acesso e o rebaixamento. Cada guia leva aos resultados e "
                  "classificações disponíveis no Latente."),
        "sections": [("Competições", ["pt/brasileirao-serie-a.html", "pt/brasileirao-serie-b.html",
                                       "pt/brasileirao-serie-c.html", "pt/liga-portugal.html", "pt/liga-portugal-2.html"])],
        "more_h2": "Mais no Latente",
        "more": [("Guias de futebol em espanhol", "/guias-de-futbol.html"),
                 ("US sports guides (in English)", "/en/guides.html"),
                 ("Fontes e metodologia", "/pt/metodologia.html"),
                 ("Sobre o Latente", "/pt/sobre-latente.html")],
        "note": ("O Latente é um site independente de dados esportivos, sem vínculo com federações, "
                 "ligas ou clubes. Os nomes pertencem aos seus titulares."),
    },
]


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def lang_nav(ui_key: str) -> str:
    current = "en" if ui_key == "en" else "pt"
    links = [("es", "/guias-de-futbol.html", "ES"), ("en", "/en/guides.html", "EN"),
             ("pt-BR", "/pt/guias.html", "PT")]
    parts = []
    for lang, href, label in links:
        aria = ' aria-current="page"' if lang.startswith(current) else ""
        parts.append(f'<a class="editorial-language" href="{href}" lang="{lang}"{aria}>{label}</a>')
    return ('<nav class="editorial-languages" aria-label="Idioma / Language">'
            + "".join(parts) + "</nav>")


def head(page: dict, ui: dict, kind: str, extra_head: str = "") -> str:
    url = f"{SITE}/{page['path']}"
    ld = {"@context": "https://schema.org", "@type": kind, "name": page["title"].split(" | ")[0],
          "description": page["description"], "inLanguage": ui["locale"], "url": url,
          "isPartOf": {"@type": "WebSite", "name": "Latente", "url": f"{SITE}/"},
          "publisher": {"@type": "Organization", "name": "Latente", "url": f"{SITE}/"}}
    return (
        f'<!doctype html><html lang="{ui["lang"]}"><head><meta charset="utf-8"/>'
        '<meta name="viewport" content="width=device-width,initial-scale=1"/>'
        '<meta name="theme-color" content="#eef8ff"/><link rel="stylesheet" href="/editorial.css"/>'
        '<link rel="stylesheet" href="/guide-plus.css"/>'
        '<link rel="icon" href="/latente-mark.png?v=3"/>'
        f'<title>{esc(page["title"])}</title><meta name="description" content="{esc(page["description"])}"/>'
        '<meta name="robots" content="index,follow,max-image-preview:large"/>'
        f'<link rel="canonical" href="{url}"/><link rel="alternate" hreflang="{ui["locale"]}" href="{url}"/>'
        f'<meta property="og:title" content="{esc(page["title"])}"/><meta property="og:url" content="{url}"/>'
        f'<meta property="og:type" content="article"/><meta property="og:description" content="{esc(page["description"])}"/>'
        f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'
        f'<script src="/editorial-language.js" defer></script>{extra_head}</head><body class="guide-plus">'
        '<header class="site-header"><a class="brand" href="/"><img class="latente-full-logo" '
        'src="/latente-logo-3d.png" width="150" height="50" alt="Latente"/></a>'
        f'{lang_nav(page["ui"])}</header>'
    )


def live_board(page: dict, ui: dict) -> str:
    live = page["live"]
    attrs = [f'data-live data-lang="{ui["lang"]}"']
    if "us" in live:
        attrs.append(f'data-us="{esc(live["us"])}"')
    if "league" in live:
        attrs.append(f'data-league="{int(live["league"])}"')
    if live.get("news"):
        attrs.append(f'data-news="{esc(live["news"])}"')
    if live.get("news_sources"):
        attrs.append(f'data-news-sources="{esc(",".join(live["news_sources"]))}"')
    if live.get("news_match"):
        attrs.append(f'data-news-match="{esc(live["news_match"])}"')
    modules = ["recent", "upcoming"] + (["standings"] if "league" in live else []) + ["news"]
    cards = "".join(
        f'<div class="live-card" data-module="{m}"><h3>{esc(ui["m"][m])}</h3>'
        f'<p class="live-empty">{esc(ui["board_fallback"])}</p></div>' for m in modules)
    return (f'<section class="live-board" {" ".join(attrs)}><h2>{esc(ui["board_h2"])}</h2>'
            f'<div class="live-grid">{cards}</div><p class="live-note">{esc(ui["board_note"])} {esc(ui["marks_note"])}</p></section>')


# Competition logos: the same editorial sources the main app already shows
# (API-Football league images; verified Wikimedia Commons files for US leagues).
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/"
US_LOGO_FILES = {
    "nba": "National Basketball Association logo 2017-present.svg",
    "wnba": "WNBA logo.png",
    "nfl": "NFL wordmark logo 2008.svg",
    "nhl": "National Hockey League shield.svg",
    "mlb": "Major League Baseball logo.svg",
}


def league_logo(page: dict) -> str:
    live = page["live"]
    if "league" in live:
        return f"https://media.api-sports.io/football/leagues/{int(live['league'])}.png"
    return COMMONS + quote(US_LOGO_FILES[live["us"]])


def logo_tile(page: dict, ui: dict, cls: str, lazy: bool) -> str:
    alt = ui["logo_alt"].format(name=page["name"])
    loading = ' loading="lazy"' if lazy else ""
    return (f'<div class="{cls}"><img class="guide-league-logo" data-mark src="{league_logo(page)}" '
            f'alt="{esc(alt)}" width="96" height="96" decoding="async"{loading} referrerpolicy="no-referrer"/></div>')


def guide_page(page: dict) -> str:
    ui = UI[page["ui"]]
    url = f"{SITE}/{page['path']}"
    out = [head(page, ui, "Article", '<script src="/guide-live.js" defer></script>'), "<main>",
           '<header class="guide-banner"><div>'
           f'<span class="eyebrow">{esc(page.get("eyebrow", ui["eyebrow"]))}</span><h1>{esc(page["h1"])}</h1>'
           f'<p class="guide-lede">{esc(page["intro"])}</p><div class="guide-chips">'
           + "".join(f"<span>{esc(c)}</span>" for c in page["chips"]) + "</div></div>"
           '<div class="guide-visual">'
           f'<img class="guide-banner-art" src="/images/guides/{page["hero"].replace("-3d.svg", "-night.svg")}" width="640" height="300" '
           f'alt="{esc(page["hero_alt"])}"/>{logo_tile(page, ui, "guide-mark", False)}</div></header>',
           live_board(page, ui),
           f'<h2>{esc(ui["live_h2"])}</h2><p>{esc(ui["live_p"])}</p><div class="guide-actions">'
           + "".join(f'<a href="{href}">{esc(label)}</a>' for label, href in page["actions"])
           + "</div>",
           f'<table class="guide-facts"><caption>{esc(ui["facts_caption"])}</caption><tbody>'
           + "".join(f'<tr><th scope="row">{esc(k)}</th><td>{esc(v)}</td></tr>' for k, v in page["facts"])
           + "</tbody></table>"]
    for h2, paragraphs in page["sections"]:
        out.append(f"<section><h2>{esc(h2)}</h2>" + "".join(f"<p>{esc(p)}</p>" for p in paragraphs)
                   + "</section>")
    share_text = ui["share_text"].format(name=page["name"])
    wa = quote(f"{share_text}: {url}", safe="")
    tg_url, tg_text = quote(url, safe=""), quote(share_text, safe="")
    out.append(f'<div class="guide-share" aria-label="{esc(ui["share"])}"><span>{esc(ui["share"])}</span>'
               f'<a href="https://wa.me/?text={wa}" target="_blank" rel="nofollow noopener noreferrer">WhatsApp ↗</a>'
               f'<a href="https://t.me/share/url?url={tg_url}&amp;text={tg_text}" target="_blank" '
               f'rel="nofollow noopener noreferrer">Telegram ↗</a></div>')
    out.append(f'<h2>{esc(ui["faq"])}</h2>'
               + "".join(f"<h3>{esc(q)}</h3><p>{esc(a)}</p>" for q, a in page["faq"]))
    links = [(ui["back"], ui["hub"])] + page.get("extra_links", []) + [(ui["method"], ui["method_href"])]
    out.append("<p>" + " · ".join(f'<a href="{href}">{esc(label)}</a>' for label, href in links) + "</p>")
    out.append("</main>" + ui["footer"] + "</body></html>\n")
    return "".join(out)


def hub_page(hub: dict, guides: dict) -> str:
    ui = UI[hub["ui"]]
    blocks = []
    for section_h2, paths in hub["sections"]:
      items = []
      for path in paths:
        g = guides[path]
        art = g["hero"].replace("-3d.svg", "-night.svg")
        items.append(f'<li><a href="/{path}"><div class="guide-visual"><img src="/images/guides/{art}" width="640" height="300" '
                     f'alt="" loading="lazy"/>{logo_tile(g, ui, "guide-mark guide-mark--card", True)}</div>'
                     f'<strong>{esc(g["h1"])}</strong><span>{esc(g["description"])}</span></a></li>')
      blocks.append(f'<h2>{esc(section_h2)}</h2><ul class="guide-cards">{"".join(items)}</ul>')
    return "".join([
        head(hub, ui, "CollectionPage", '<script src="/guide-live.js" defer></script>'), "<main>",
        '<header class="guide-banner"><div>'
        f'<span class="eyebrow">{esc(hub.get("eyebrow", ui["eyebrow"]))}</span><h1>{esc(hub["h1"])}</h1>'
        f'<p class="guide-lede">{esc(hub["intro"])}</p></div>'
        f'<img class="guide-banner-art" src="/images/guides/{hub["art"]}" width="640" height="300" alt=""/></header>',
        "".join(blocks),
        f'<h2>{esc(hub["more_h2"])}</h2><ul>'
        + "".join(f'<li><a href="{href}">{esc(label)}</a></li>' for label, href in hub["more"]) + "</ul>",
        f'<p>{esc(hub["note"])} {esc(ui["marks_note"])}</p>', "</main>", ui["footer"], "</body></html>\n",
    ])


def main() -> None:
    by_path = {g["path"]: g for g in GUIDES}
    for g in GUIDES:
        (PUBLIC / g["path"]).write_text(guide_page(g), encoding="utf-8")
        print("wrote", g["path"])
    for hub in HUBS:
        (PUBLIC / hub["path"]).write_text(hub_page(hub, by_path), encoding="utf-8")
        print("wrote", hub["path"])


if __name__ == "__main__":
    main()
