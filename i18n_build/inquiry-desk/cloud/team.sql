-- Private SANFAN database. Apply desk.sql next.
CREATE TABLE desk_staff(
 id TEXT PRIMARY KEY,name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('admin','manager','sales')),
 digest TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE desk_sessions(
 digest TEXT PRIMARY KEY,staff TEXT NOT NULL REFERENCES desk_staff(id),
 revision INTEGER NOT NULL,expires INTEGER NOT NULL
);
CREATE INDEX desk_expiry ON desk_sessions(expires);
CREATE TABLE desk_audit(
 id INTEGER PRIMARY KEY,actor TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,created INTEGER NOT NULL
);
CREATE TABLE inquiries(
 id TEXT PRIMARY KEY CHECK(id GLOB 'SF*' AND length(id)=16),created INTEGER NOT NULL,
 locale TEXT NOT NULL,source TEXT NOT NULL,name TEXT NOT NULL,
 email TEXT NOT NULL,phone TEXT NOT NULL,
 company TEXT NOT NULL,item TEXT NOT NULL,message TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}'
);
