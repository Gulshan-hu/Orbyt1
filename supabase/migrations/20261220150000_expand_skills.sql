-- Expand orbyt.skills with 49 additional skills across new and existing
-- categories. Existing 10 skills (skill_id 1-10) are untouched. skill_name
-- has a UNIQUE constraint (uq_skills_name), so ON CONFLICT (skill_name) DO
-- NOTHING makes this safe to re-run.

INSERT INTO orbyt.skills (skill_name, category) VALUES
  ('C', 'Programming'),
  ('C#', 'Programming'),
  ('TypeScript', 'Programming'),
  ('Go', 'Programming'),
  ('PHP', 'Programming'),
  ('Algorithms & Data Structures', 'Programming'),

  ('HTML & CSS', 'Web Development'),
  ('Node.js', 'Web Development'),
  ('Next.js', 'Web Development'),
  ('Vue.js', 'Web Development'),
  ('Tailwind CSS', 'Web Development'),
  ('REST API Design', 'Web Development'),

  ('Flutter', 'Mobile'),
  ('React Native', 'Mobile'),
  ('Android (Kotlin)', 'Mobile'),
  ('iOS (Swift)', 'Mobile'),

  ('PostgreSQL', 'Database'),
  ('MySQL', 'Database'),
  ('MongoDB', 'Database'),
  ('Database Design', 'Database'),

  ('Deep Learning', 'AI'),
  ('NLP', 'AI'),
  ('Prompt Engineering', 'AI'),

  ('Data Analysis', 'Data'),
  ('Data Visualization', 'Data'),
  ('Statistics', 'Data'),
  ('Excel', 'Data'),

  ('Raspberry Pi', 'Hardware'),
  ('Embedded Systems', 'Hardware'),
  ('IoT', 'Hardware'),
  ('Circuit Design', 'Hardware'),
  ('3D Printing', 'Hardware'),

  ('CAD Modeling', 'Engineering'),
  ('MATLAB', 'Engineering'),

  ('Git & GitHub', 'DevOps & Cloud'),
  ('Docker', 'DevOps & Cloud'),
  ('Linux', 'DevOps & Cloud'),
  ('CI/CD', 'DevOps & Cloud'),
  ('AWS', 'DevOps & Cloud'),
  ('Computer Networks', 'DevOps & Cloud'),

  ('Web Security', 'Cybersecurity'),
  ('Cryptography', 'Cybersecurity'),

  ('UI/UX Design', 'Design'),
  ('Figma', 'Design'),
  ('Graphic Design', 'Design'),
  ('Video Editing', 'Design'),

  ('Project Management', 'Management'),
  ('Public Speaking', 'Management'),
  ('Technical Writing', 'Management')
ON CONFLICT (skill_name) DO NOTHING;
