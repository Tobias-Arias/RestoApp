-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.empleados (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email character varying NOT NULL UNIQUE,
  nombre character varying NOT NULL,
  rol character varying NOT NULL CHECK (rol::text = ANY (ARRAY['gerente'::character varying, 'mozo'::character varying, 'cocinero'::character varying]::text[])),
  activo boolean DEFAULT true,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT empleados_pkey PRIMARY KEY (id)
);
CREATE TABLE public.factura_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  factura_id uuid,
  producto_id uuid,
  cantidad integer NOT NULL,
  precio_unitario numeric NOT NULL,
  subtotal numeric NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT factura_items_pkey PRIMARY KEY (id),
  CONSTRAINT factura_items_factura_id_fkey FOREIGN KEY (factura_id) REFERENCES public.facturas(id),
  CONSTRAINT factura_items_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES public.productos(id)
);
CREATE TABLE public.facturas (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  mesa_id uuid,
  mozo_id uuid,
  total numeric NOT NULL,
  propina numeric DEFAULT 0,
  estado text DEFAULT 'pendiente'::text CHECK (estado = ANY (ARRAY['pendiente'::text, 'pagada'::text, 'anulada'::text])),
  metodo_pago text CHECK (metodo_pago = ANY (ARRAY['efectivo'::text, 'tarjeta'::text, 'transferencia'::text])),
  fecha_creacion timestamp with time zone DEFAULT now(),
  fecha_pago timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT facturas_pkey PRIMARY KEY (id),
  CONSTRAINT facturas_mesa_id_fkey FOREIGN KEY (mesa_id) REFERENCES public.mesas(id),
  CONSTRAINT facturas_mozo_id_fkey FOREIGN KEY (mozo_id) REFERENCES public.empleados(id)
);
CREATE TABLE public.mesas (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  numero integer NOT NULL UNIQUE,
  estado character varying DEFAULT 'libre'::character varying CHECK (estado::text = ANY (ARRAY['libre'::character varying, 'ocupada'::character varying]::text[])),
  mozo_id uuid,
  cliente_nombre character varying,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT mesas_pkey PRIMARY KEY (id),
  CONSTRAINT mesas_mozo_id_fkey FOREIGN KEY (mozo_id) REFERENCES public.empleados(id)
);
CREATE TABLE public.pedido_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL,
  producto_id uuid NOT NULL,
  cantidad integer NOT NULL,
  precio_unitario numeric NOT NULL,
  notas text,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT pedido_items_pkey PRIMARY KEY (id),
  CONSTRAINT pedido_items_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES public.pedidos(id),
  CONSTRAINT pedido_items_producto_id_fkey FOREIGN KEY (producto_id) REFERENCES public.productos(id)
);
CREATE TABLE public.pedidos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  mesa_id uuid NOT NULL,
  estado character varying DEFAULT 'pendiente'::character varying CHECK (estado::text = ANY (ARRAY['pendiente'::character varying, 'en_cocina'::character varying, 'listo'::character varying, 'entregado'::character varying, 'completado'::character varying]::text[])),
  total numeric DEFAULT 0,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT pedidos_pkey PRIMARY KEY (id),
  CONSTRAINT pedidos_mesa_id_fkey FOREIGN KEY (mesa_id) REFERENCES public.mesas(id)
);
CREATE TABLE public.productos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre character varying NOT NULL,
  descripcion text,
  precio numeric NOT NULL,
  categoria character varying NOT NULL,
  activo boolean DEFAULT true,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT productos_pkey PRIMARY KEY (id)
);