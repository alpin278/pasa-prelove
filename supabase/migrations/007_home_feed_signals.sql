-- =============================================================================
-- Pasa Prelove — 007: Sinyal Agregat Feed Beranda (Top Seller & Naik Daun)
-- Mengembalikan agregasi anonim jumlah klik WhatsApp 14 hari terakhir per
-- listing dan total barang terjual per penjual tanpa membuka baris mentah
-- tabel wa_clicks ke publik.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_home_feed_signals()
RETURNS TABLE (
  listing_id uuid,
  seller_id uuid,
  recent_wa_clicks bigint,
  seller_sold_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH recent_clicks AS (
    SELECT
      wc.listing_id,
      COUNT(*)::bigint AS click_count
    FROM public.wa_clicks wc
    WHERE wc.dibuat_pada >= (now() - interval '14 days')
    GROUP BY wc.listing_id
  ),
  seller_sold AS (
    SELECT
      l.seller_id,
      COUNT(*)::bigint AS sold_count
    FROM public.listings l
    WHERE l.status = 'terjual'
    GROUP BY l.seller_id
  )
  SELECT
    l.id AS listing_id,
    l.seller_id,
    COALESCE(rc.click_count, 0)::bigint AS recent_wa_clicks,
    COALESCE(ss.sold_count, 0)::bigint AS seller_sold_count
  FROM public.listings l
  LEFT JOIN recent_clicks rc ON rc.listing_id = l.id
  LEFT JOIN seller_sold ss ON ss.seller_id = l.seller_id
  WHERE l.status = 'aktif'
    AND l.tayang_sampai > now()
    AND public.is_active_seller(l.seller_id);
$$;

GRANT EXECUTE ON FUNCTION public.get_home_feed_signals() TO anon, authenticated;
