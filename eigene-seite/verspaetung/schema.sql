-- How late the trains and buses of Oelde were. README.md says how to set it up. Times are in milliseconds since 1970, delays in seconds.
-- One line for each call of a trip. It is known by what a passenger knows of it and not by the id of the trip, because every new timetable brings new ids.
CREATE TABLE IF NOT EXISTS halt (
  tag TEXT NOT NULL,        -- the day of the timetable, such as 20270102. A trip after midnight can still belong to the day before
  linie TEXT NOT NULL,
  ziel TEXT NOT NULL,       -- the last stop of the trip
  ort TEXT NOT NULL,        -- the station as in tagesplan.mjs. Of a bus only one is there
  plan INTEGER NOT NULL,    -- when it should leave, or arrive at its last stop
  nr INTEGER NOT NULL,      -- 0, or 1 and more for another trip with all the same, such as the second part of a train
  plan_an INTEGER, plan_ab INTEGER,
  spaet_an INTEGER, spaet_ab INTEGER, -- the last that was said. Below 0 is early, and NULL is unknown, which is not the same as on time
  genau INTEGER,            -- 1 if it was said for this call, 0 if it is carried on from an earlier one of the same trip, NULL if nothing is known
  entfaellt INTEGER NOT NULL DEFAULT 0, -- 1 if the trip is canceled or leaves this call out
  gemeldet INTEGER,         -- how new the feed was that said so last
  PRIMARY KEY (tag, linie, ziel, ort, plan, nr)
) WITHOUT ROWID;
-- One line for each time the program asked, so that a gap can be told from a quiet night.
CREATE TABLE IF NOT EXISTS abruf (
  zeit INTEGER PRIMARY KEY,
  stand INTEGER,            -- how new the feed was
  fahrten INTEGER,          -- how many trips of Oelde were due
  gemeldet INTEGER,         -- how many of them the feed knew. 0 all day long means that the timetable and the feed don't fit together
  fehler TEXT
);
