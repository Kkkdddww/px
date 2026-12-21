-- 샘플 코트 (is_sample = true). 위치·정보는 실제 코트가 아니다.
-- 2027년 1월 현장 조사 후 실제 코트 10곳으로 바꾼다 (docs/tapin-launch-plan.md 2장).
insert into public.courts (slug, name, address, lat, lng, hoops, full_court, lights, lights_off, surface, open_hours, amenities, vibe_tags, is_sample) values
  ('sample-1', '샘플 코트 1', '동대문구 (샘플)', 37.5968, 127.0560, 2, false, true, '22:00', '우레탄', '24시간', '{화장실}', '{즐겜}', true),
  ('sample-2', '샘플 코트 2', '동대문구 (샘플)', 37.5990, 127.0600, 4, true,  true, '23:00', '우레탄', '24시간', '{화장실,주차}', '{빡겜}', true),
  ('sample-3', '샘플 코트 3', '동대문구 (샘플)', 37.5935, 127.0525, 1, false, false, null,   '아스팔트', '24시간', '{}', '{}', true),
  ('sample-4', '샘플 코트 4', '동대문구 (샘플)', 37.5995, 127.0505, 1, false, true, '21:00', '우레탄', '평일 18시 이후', '{}', '{}', true),
  ('sample-5', '샘플 코트 5', '동대문구 (샘플)', 37.5945, 127.0610, 2, true,  true, '22:00', '우레탄', '24시간', '{편의점}', '{즐겜}', true);
