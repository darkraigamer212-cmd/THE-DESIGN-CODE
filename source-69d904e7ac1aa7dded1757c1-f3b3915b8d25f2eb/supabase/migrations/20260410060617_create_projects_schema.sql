/*
  # Create Projects Schema for Curtain/Wallpaper Business

  ## Tables Created
  
  ### 1. `projects`
  - `id` (uuid, primary key) - Unique identifier
  - `project_name` (text, not null) - Name of the project
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. `project_items`
  - `id` (uuid, primary key) - Unique identifier
  - `project_id` (uuid, foreign key → projects.id) - Links item to a project
  - `location` (text) - Room/window location description
  - `width` (numeric) - Width in inches
  - `height` (numeric) - Height in inches
  - `price_per_m2` (numeric) - Price per square meter in ₹
  - `sort_order` (integer) - Preserves row ordering

  ## Security
  - RLS enabled on both tables
  - Public access policies for single-password app (no user accounts)
  - All operations allowed for authenticated and anon roles (app handles auth at app level)

  ## Notes
  - This is a single-user business app protected by a shared app-level password
  - Foreign key with CASCADE delete ensures project_items are removed when a project is deleted
  - updated_at is automatically managed via trigger
*/

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  location text DEFAULT '',
  width numeric DEFAULT 0,
  height numeric DEFAULT 0,
  price_per_m2 numeric DEFAULT 0,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS projects_updated_at ON projects;
CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to projects"
  ON projects FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert to projects"
  ON projects FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update to projects"
  ON projects FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow delete to projects"
  ON projects FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow all access to project_items"
  ON project_items FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert to project_items"
  ON project_items FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update to project_items"
  ON project_items FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow delete to project_items"
  ON project_items FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS project_items_project_id_idx ON project_items(project_id);
CREATE INDEX IF NOT EXISTS project_items_sort_order_idx ON project_items(project_id, sort_order);
