-- Add server-side content length constraint on product_reviews
ALTER TABLE public.product_reviews ADD CONSTRAINT review_content_length CHECK (char_length(content) <= 1000);

-- Also add length constraints on special_orders for defense in depth
ALTER TABLE public.special_orders ADD CONSTRAINT special_order_name_length CHECK (char_length(customer_name) <= 100);
ALTER TABLE public.special_orders ADD CONSTRAINT special_order_phone_length CHECK (char_length(customer_phone) <= 20);
ALTER TABLE public.special_orders ADD CONSTRAINT special_order_description_length CHECK (char_length(description) <= 1000);
ALTER TABLE public.special_orders ADD CONSTRAINT special_order_link_length CHECK (char_length(reference_link) <= 500);