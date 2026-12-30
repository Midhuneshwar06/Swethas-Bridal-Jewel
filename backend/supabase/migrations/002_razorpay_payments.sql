alter table public.orders
add column if not exists payment_provider text default 'razorpay',
add column if not exists payment_status text not null default 'pending',
add column if not exists razorpay_order_id text,
add column if not exists razorpay_payment_id text,
add column if not exists razorpay_signature text,
add column if not exists paid_at timestamptz;

alter table public.orders
alter column status set default 'pending';

create unique index if not exists orders_razorpay_payment_id_unique
on public.orders(razorpay_payment_id)
where razorpay_payment_id is not null;
