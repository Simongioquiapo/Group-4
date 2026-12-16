-- =========================================================
-- Seed data — realistic Filipino sari-sari store products
-- Run AFTER 01_schema.sql and 02_rls.sql
-- =========================================================

insert into public.categories (name, description) values
  ('Beverages', 'Softdrinks, juices, water, coffee'),
  ('Snacks', 'Chips, biscuits, candies, crackers'),
  ('Canned Goods', 'Sardines, corned beef, tuna, meatloaf'),
  ('Instant Noodles', 'Pancit canton, mami, instant cup noodles'),
  ('Condiments', 'Soy sauce, vinegar, patis, ketchup'),
  ('Hygiene', 'Soap, shampoo, toothpaste, detergent'),
  ('Cigarettes', 'Stick and pack cigarettes'),
  ('Rice & Grains', 'Bigas, sugar, salt'),
  ('Frozen', 'Ice candy, hotdogs, processed meat')
on conflict (name) do nothing;

insert into public.suppliers (name, contact_person, phone, email, address) values
  ('Puregold Wholesale', 'Maria Santos', '0917-111-2222', 'orders@puregold.ph', 'Manila'),
  ('San Miguel Distributor', 'Jose Cruz', '0918-333-4444', 'smd@smc.com.ph', 'Pasig'),
  ('Universal Robina Corp', 'Ana Reyes', '0919-555-6666', 'sales@urc.com.ph', 'Quezon City'),
  ('Procter & Gamble PH', 'Luis Tan', '0920-777-8888', 'pg.ph@pg.com', 'Makati'),
  ('Local Palengke', 'Nena Dela Cruz', '0921-999-0000', null, 'Marikina');

insert into public.products (name, sku, category_id, supplier_id, cost_price, selling_price, quantity, min_stock, expiration_date)
select
  v.name, v.sku,
  (select id from public.categories where name = v.category),
  (select id from public.suppliers where name = v.supplier),
  v.cost, v.price, v.qty, v.min_stock, v.exp
from (values
  ('Coca-Cola 1.5L', 'BEV-COKE-1500', 'Beverages', 'San Miguel Distributor', 45.00, 65.00, 40, 10, current_date + 120),
  ('Royal Tru-Orange 500ml', 'BEV-ROYAL-500', 'Beverages', 'San Miguel Distributor', 20.00, 28.00, 50, 12, current_date + 100),
  ('Kopiko 3-in-1 Coffee (25s)', 'BEV-KOPIKO-25', 'Beverages', 'Universal Robina Corp', 110.00, 140.00, 20, 5, current_date + 365),
  ('Piattos Cheese 85g', 'SNK-PIATTOS-85', 'Snacks', 'Universal Robina Corp', 22.00, 30.00, 60, 15, current_date + 180),
  ('Jack n Jill Nova 78g', 'SNK-NOVA-78', 'Snacks', 'Universal Robina Corp', 18.00, 26.00, 45, 10, current_date + 180),
  ('Chippy BBQ 110g', 'SNK-CHIPPY-110', 'Snacks', 'Universal Robina Corp', 16.00, 24.00, 8, 10, current_date + 150),
  ('555 Sardines 155g', 'CAN-555-155', 'Canned Goods', 'Puregold Wholesale', 22.00, 30.00, 70, 20, current_date + 400),
  ('Argentina Corned Beef 150g', 'CAN-ARG-150', 'Canned Goods', 'Puregold Wholesale', 35.00, 48.00, 40, 12, current_date + 300),
  ('Lucky Me Pancit Canton Original', 'NDL-LM-PC-ORIG', 'Instant Noodles', 'Universal Robina Corp', 12.00, 17.00, 100, 30, current_date + 240),
  ('Lucky Me Chicken Mami', 'NDL-LM-MAMI', 'Instant Noodles', 'Universal Robina Corp', 10.00, 15.00, 3, 25, current_date + 200),
  ('Silver Swan Soy Sauce 385ml', 'CON-SSS-385', 'Condiments', 'Puregold Wholesale', 28.00, 38.00, 30, 10, current_date + 365),
  ('Datu Puti Vinegar 385ml', 'CON-DPV-385', 'Condiments', 'Puregold Wholesale', 24.00, 34.00, 32, 10, current_date + 365),
  ('Safeguard Classic Soap 130g', 'HYG-SG-SOAP', 'Hygiene', 'Procter & Gamble PH', 30.00, 42.00, 25, 10, current_date + 720),
  ('Colgate Toothpaste 50ml', 'HYG-COLG-50', 'Hygiene', 'Procter & Gamble PH', 42.00, 58.00, 18, 8, current_date + 600),
  ('Tide Bar 130g', 'HYG-TIDE-130', 'Hygiene', 'Procter & Gamble PH', 25.00, 35.00, 22, 10, current_date + 500),
  ('Marlboro Red Stick', 'CIG-MARL-RED', 'Cigarettes', 'Local Palengke', 7.00, 10.00, 200, 50, null),
  ('Jasmine Rice per kilo', 'RIC-JAS-KG', 'Rice & Grains', 'Local Palengke', 50.00, 62.00, 80, 20, current_date + 200),
  ('White Sugar per kilo', 'RIC-SUG-KG', 'Rice & Grains', 'Local Palengke', 60.00, 75.00, 15, 10, current_date + 365),
  ('Hotdog Tender Juicy 1pc', 'FRZ-TJ-1', 'Frozen', 'Puregold Wholesale', 12.00, 18.00, 40, 15, current_date + 5),
  ('Ice Candy (assorted)', 'FRZ-ICE-CANDY', 'Frozen', 'Local Palengke', 3.00, 8.00, 60, 20, current_date + 2)
) as v(name, sku, category, supplier, cost, price, qty, min_stock, exp)
on conflict (sku) do nothing;