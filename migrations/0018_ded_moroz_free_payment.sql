-- Apply in one migration so the application's payment_status column is always available.
ALTER TABLE dm_orders RENAME COLUMN payment_status TO previous_payment_status;

ALTER TABLE dm_orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unmarked'
  CHECK (payment_status IN ('unmarked', 'unpaid', 'paid', 'free'));

UPDATE dm_orders SET payment_status = previous_payment_status;

ALTER TABLE dm_orders DROP COLUMN previous_payment_status;
