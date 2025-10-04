-- Initialize the sign language database
-- This script runs when the PostgreSQL container starts for the first time

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- The tables will be created by SQLAlchemy/Alembic migrations
-- This file is here for any custom initialization if needed

-- Insert any default data here
-- For example, default glossary entries or system settings
