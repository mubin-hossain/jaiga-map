-- Only run in development — insert major Dhaka areas
-- In production, areas are loaded via admin tooling

insert into areas (name, slug, city, country, center) values
  ('Dhanmondi',    'dhanmondi',    'Dhaka', 'BD', ST_GeogFromText('POINT(90.3742 23.7461)')),
  ('Gulshan',      'gulshan',      'Dhaka', 'BD', ST_GeogFromText('POINT(90.4152 23.7925)')),
  ('Mirpur',       'mirpur',       'Dhaka', 'BD', ST_GeogFromText('POINT(90.3667 23.8069)')),
  ('Motijheel',    'motijheel',    'Dhaka', 'BD', ST_GeogFromText('POINT(90.4220 23.7279)')),
  ('Old Dhaka',    'old-dhaka',    'Dhaka', 'BD', ST_GeogFromText('POINT(90.4075 23.7082)')),
  ('Uttara',       'uttara',       'Dhaka', 'BD', ST_GeogFromText('POINT(90.3996 23.8759)')),
  ('Banani',       'banani',       'Dhaka', 'BD', ST_GeogFromText('POINT(90.4054 23.7937)')),
  ('Mohammadpur',  'mohammadpur',  'Dhaka', 'BD', ST_GeogFromText('POINT(90.3571 23.7631)'));