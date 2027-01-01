CREATE TABLE IF NOT EXISTS inquiry_events (
 inquiry_id TEXT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
 version INTEGER NOT NULL CHECK(version>0),
 actor TEXT NOT NULL,
 recorded INTEGER NOT NULL,
 owner TEXT NOT NULL,
 stage TEXT NOT NULL CHECK(stage IN ('new','working','quoted','won','closed')),
 due TEXT NOT NULL, channel TEXT NOT NULL, note TEXT NOT NULL,
 PRIMARY KEY(inquiry_id, version)
);
CREATE VIEW IF NOT EXISTS inquiry_work AS
 SELECT i.id,i.created*1000 AS created,i.locale,i.source,i.name,i.email,i.phone,i.company,i.item,i.message,i.details,
        COALESCE(e.version,0) AS version,COALESCE(e.owner,'') AS owner,
        COALESCE(e.stage,'new') AS stage,COALESCE(e.due,'') AS due
 FROM inquiries i LEFT JOIN inquiry_events e
 ON e.inquiry_id=i.id AND e.version=(SELECT max(version) FROM inquiry_events WHERE inquiry_id=i.id);
