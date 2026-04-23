
CREATE TABLE IF NOT EXISTS pokemons (
    id          SERIAL PRIMARY KEY,
    pokemonName TEXT NOT NULL,
    catched     BOOLEAN DEFAULT false,
    catchDate   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pokemons_catched ON pokemons(catched);
CREATE INDEX IF NOT EXISTS idx_pokemons_catchDate ON pokemons(catchDate);


INSERT INTO pokemons (pokemonName, catched)
VALUES 
    ('Charizard', false),
    ('Blaziken', true),
    ('Lugia', false),
    ('Pikachu', false)
ON CONFLICT DO NOTHING;   -- Prevents duplicate inserts if script runs multiple times


DO $$
BEGIN
    RAISE NOTICE 'PostgreSQL database "pokemon_db" has been successfully initialized';
    RAISE NOTICE '   Table "pokemons" is ready with sample data.';
END $$;