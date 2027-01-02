-- The history of Oelde, in the database `oelde-verlauf` at Cloudflare. README.md says how to set it up.
-- One line for each message of a sensor. Times are in milliseconds since 1970.
CREATE TABLE IF NOT EXISTS messung (
  sensor TEXT NOT NULL,     -- its "End device ID" in The Things Network
  zeit INTEGER NOT NULL,    -- when the network heard it
  zaehler INTEGER,          -- the sensor's own count of its messages. A number left out is a message that got lost
  port INTEGER,             -- says which form the bytes have
  roh TEXT,                 -- the bytes as the sensor sent them, in Base64. They stay true even if somebody reads them wrongly today
  gelesen TEXT,             -- what the decoder in The Things Network made of them, as JSON. It can be wrong
  PRIMARY KEY (sensor, zeit)
) WITHOUT ROWID;
