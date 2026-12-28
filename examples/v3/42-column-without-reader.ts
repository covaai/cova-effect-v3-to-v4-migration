import pg from "pg"

// A search vector, as Postgres sends it for: select to_tsvector('one')
console.log("tsvector:", pg.types.getTypeParser(3614)("'one':1"))
