-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(20),
  enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Face embeddings table (1+ per user)
CREATE TABLE face_embeddings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  embedding vector(512),
  captured_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  image_path VARCHAR(255)
);

-- Index for fast vector similarity search
CREATE INDEX face_embeddings_embedding_idx ON face_embeddings USING ivfflat (embedding vector_cosine_ops);

-- Attendance logs
CREATE TABLE attendance_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  detected_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  confidence FLOAT,
  image_path VARCHAR(255)
);

-- Enrollment images
CREATE TABLE enrollment_images (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  image_path VARCHAR(255),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
