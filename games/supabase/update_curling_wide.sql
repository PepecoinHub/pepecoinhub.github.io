-- POND CURLING: a wider pond (owner, 7 Dec 2026). The pond goes from 400 to 520 units wide: the frogs fall off
-- at x < 30 or x > 490 (was 370), the lily pad is at x 260 (was 200), the launch stones at 190 and 330 (were 130
-- and 270). Everything moves 60 to the right, so the frogs already on the water in running matches are moved by
-- the same 60 and keep their place on the lily.
--
-- Run once in the Supabase SQL editor, BEFORE the page with the wider pond goes live (docs/games/js/curling-sim.js
-- must match this function, tests/curling-parity checks it). Safe to run again: the move of the stored frogs
-- happens only once (games.curl_geometry remembers it).

create or replace function games.curl_sim(p_board jsonb, p_shots jsonb) returns jsonb
language plpgsql immutable set search_path = '' set extra_float_digits = 3 as $$
declare
  side int[] := '{}'; x float8[] := '{}'; y float8[] := '{}'; vx float8[] := '{}'; vy float8[] := '{}';
  sp float8[] := '{}'; al boolean[] := '{}';
  spins float8[] := array[-1.6, -1, 0, 1, 1.6]::float8[];
  c_three float8 := 3; c_two float8 := 2; c_d float8 := 28; c_e float8 := 0.93; c_keep float8 := 0.3;
  c_stop float8 := 0.04; c_spin float8 := 0.003; c_one float8 := 1; c_fr float8 := 0.986; c_pad float8 := 0.997;
  px float8 := 260; py float8 := 215; pr float8 := 112;   -- 520 wide since 7 Dec 2026 (update_curling_wide.sql)
  e jsonb; n int; i int; j int; k int; frames int := 0; moving boolean;
  dx float8; dy float8; d float8; nx float8; ny float8; ov float8; rel float8; jj float8; v float8; acc float8; ox float8; oy float8;
  s int[] := array[0, 0]; best int := null; bd float8 := 1e9; pts int; outb jsonb := '[]'::jsonb; m int := 0;
begin
  for e in select value from jsonb_array_elements(coalesce(p_board, '[]'::jsonb)) loop
    side := side || (e ->> 0)::int; x := x || (e ->> 1)::float8; y := y || (e ->> 2)::float8;
    vx := vx || 0::float8; vy := vy || 0::float8; sp := sp || 0::float8; al := al || true;
  end loop;
  for i in 0..1 loop
    e := p_shots -> i;
    side := side || i; x := x || (case i when 0 then 190 else 330 end)::float8; y := y || 588::float8;
    vx := vx || (e ->> 0)::float8; vy := vy || (e ->> 1)::float8; sp := sp || spins[(e ->> 2)::int + 3]; al := al || true;
  end loop;
  n := array_length(side, 1);

  loop
    frames := frames + 1;
    exit when frames > 2400;
    for k in 1..3 loop
      for i in 1..n loop
        if al[i] then x[i] := x[i] + vx[i] / c_three; y[i] := y[i] + vy[i] / c_three; end if;
      end loop;
      for i in 1..n - 1 loop
        for j in i + 1..n loop
          if al[i] and al[j] then
            dx := x[j] - x[i]; dy := y[j] - y[i]; d := sqrt(dx * dx + dy * dy);
            if d < c_d and d <> 0 then
              nx := dx / d; ny := dy / d; ov := (c_d - d) / c_two;
              x[i] := x[i] - nx * ov; y[i] := y[i] - ny * ov; x[j] := x[j] + nx * ov; y[j] := y[j] + ny * ov;
              rel := (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
              if rel > 0 then
                jj := rel * c_e;
                vx[i] := vx[i] - jj * nx; vy[i] := vy[i] - jj * ny; vx[j] := vx[j] + jj * nx; vy[j] := vy[j] + jj * ny;
                sp[i] := sp[i] * c_keep; sp[j] := sp[j] * c_keep;
              end if;
            end if;
          end if;
        end loop;
      end loop;
      for i in 1..n loop
        if al[i] and (x[i] < 30 or x[i] > 490 or y[i] < -14 or y[i] > 654) then al[i] := false; end if;
      end loop;
    end loop;
    moving := false;
    for i in 1..n loop
      if al[i] then
        v := sqrt(vx[i] * vx[i] + vy[i] * vy[i]);
        if v < c_stop then
          vx[i] := 0; vy[i] := 0; sp[i] := 0;
        else
          if sp[i] <> 0 then
            acc := sp[i] * c_spin * least(c_one, v); ox := vx[i]; oy := vy[i];
            vx[i] := ox + (-oy) / v * acc; vy[i] := oy + ox / v * acc;
          end if;
          vx[i] := vx[i] * c_fr; vy[i] := vy[i] * c_fr; moving := true;
          if sqrt((x[i] - px) * (x[i] - px) + (y[i] - py) * (y[i] - py)) < pr then
            vx[i] := vx[i] * c_pad; vy[i] := vy[i] * c_pad;
          end if;
        end if;
      end if;
    end loop;
    exit when not moving;
  end loop;

  -- the frogs still on the water, the points and the frog closest to the middle
  for i in 1..n loop
    if al[i] then
      outb := outb || jsonb_build_array(jsonb_build_array(side[i], x[i], y[i]));
      d := sqrt((x[i] - px) * (x[i] - px) + (y[i] - py) * (y[i] - py));
      pts := case when d <= 30 then 5 when d <= 70 then 3 when d <= 112 then 1 else 0 end;
      s[side[i] + 1] := s[side[i] + 1] + pts;
      if d <= pr and d < bd then bd := d; best := m; end if;
      m := m + 1;
    end if;
  end loop;
  if best is not null then s[(outb -> best ->> 0)::int + 1] := s[(outb -> best ->> 0)::int + 1] + 2; end if;
  return jsonb_build_object('board', outb, 'score', to_jsonb(s), 'best', best, 'frames', least(frames, 2400));
end $$;

-- move the stored frogs once: current boards and the start/end of every played round (replays)
create table if not exists games.curl_geometry (id int primary key default 1 check (id = 1), width int not null);
alter table games.curl_geometry enable row level security;
revoke all on games.curl_geometry from public, anon, authenticated;

create or replace function games.curl_shift_board(b jsonb) returns jsonb
language sql immutable set search_path = '' set extra_float_digits = 3 as $$
  select coalesce(jsonb_agg(jsonb_build_array(e -> 0, (e ->> 1)::float8 + 60, e -> 2) order by o), '[]'::jsonb)
  from jsonb_array_elements(coalesce(b, '[]'::jsonb)) with ordinality as t(e, o)
$$;
revoke all on function games.curl_shift_board(jsonb) from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from games.curl_geometry where width = 520) then
    update games.curl_matches set board = games.curl_shift_board(board) where jsonb_array_length(board) > 0;
    update games.curl_rounds set start_board = games.curl_shift_board(start_board), end_board = games.curl_shift_board(end_board);
    insert into games.curl_geometry (id, width) values (1, 520) on conflict (id) do update set width = 520;
  end if;
end $$;
