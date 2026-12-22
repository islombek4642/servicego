-- Optional seed data for Service Go (run after 001_initial_schema.sql)
insert into public.providers (
  full_name,
  category,
  district,
  phone,
  hourly_rate_uzs,
  bio,
  skills,
  response_minutes,
  completed_jobs,
  rating_avg,
  reviews_count,
  is_verified,
  is_available
)
values
  (
    'Sardorbek Karimov',
    'plumbing',
    'chilonzor',
    '+998 90 412 33 10',
    90000,
    '8 yillik tajribaga ega santexnik. Quvur almashtirish, kran o‘rnatish, isitish tizimi.',
    array['Quvur', 'Kran', 'Kotel', 'Kanalizatsiya'],
    12,
    148,
    4.90,
    34,
    true,
    true
  ),
  (
    'Rustam Alimov',
    'electrical',
    'yunusobod',
    '+998 93 558 19 04',
    100000,
    'Xonadon va ofis elektr montaji, avtomat va shit yig‘ish, lyustra va rozetka o‘rnatish.',
    array['Shit montaj', 'Rozetka', 'Qisqa tutashuv', 'Lyustra'],
    15,
    112,
    4.80,
    27,
    true,
    true
  ),
  (
    'Azizbek Tursunov',
    'computer',
    'mirzo_ulugbek',
    '+998 97 701 88 45',
    120000,
    'Noutbuk va kompyuterlarni tozalash, termopasta almashtirish, Windows/macOS va Wi-Fi sozlash.',
    array['Windows/macOS', 'Noutbuk tozalash', 'Wi-Fi', 'SSD'],
    10,
    94,
    5.00,
    21,
    true,
    true
  ),
  (
    'Dilnoza Rahimova',
    'cleaning',
    'yakkasaroy',
    '+998 91 330 74 22',
    75000,
    'Kvartira va uylarni general tozalash, ta’mirdan keyingi tozalash, oynalarni yuvish.',
    array['General tozalash', 'Oyna yuvish', 'Oshxona'],
    20,
    185,
    4.90,
    49,
    true,
    true
  )
on conflict do nothing;

