-- TechCore POS & Inventory - Initial Relational Schema (Flyway V1)
-- Compatible with PostgreSQL 15+ and H2 PostgreSQL compatibility mode

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    full_name       VARCHAR(120) NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20) NOT NULL,
    is_owner        BOOLEAN NOT NULL DEFAULT FALSE,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    last_active_at  TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id              BIGSERIAL PRIMARY KEY,
    sku             VARCHAR(50) NOT NULL UNIQUE,
    name            VARCHAR(200) NOT NULL,
    short_name      VARCHAR(100) NOT NULL,
    category        VARCHAR(50) NOT NULL,
    specs_json      TEXT NOT NULL DEFAULT '[]',
    compat_json     TEXT NOT NULL DEFAULT '{}',
    cost_price      NUMERIC(12, 2) NOT NULL DEFAULT 0,
    unit_price      NUMERIC(12, 2) NOT NULL,
    stock           INT NOT NULL DEFAULT 0,
    reorder_level   INT NOT NULL DEFAULT 2,
    warranty_months INT NOT NULL DEFAULT 36,
    serial_tracked  BOOLEAN NOT NULL DEFAULT TRUE,
    status          VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    submitted_by_id BIGINT REFERENCES users(id),
    approved_by_id  BIGINT REFERENCES users(id),
    version         BIGINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customers (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(160) NOT NULL,
    phone           VARCHAR(30) NOT NULL UNIQUE,
    email           VARCHAR(160),
    city            VARCHAR(100),
    customer_since  DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bills (
    id                    BIGSERIAL PRIMARY KEY,
    bill_number           INT NOT NULL UNIQUE,
    invoice_number        VARCHAR(50) NOT NULL UNIQUE,
    counter_no            INT NOT NULL DEFAULT 1,
    customer_id           BIGINT REFERENCES customers(id),
    cashier_id            BIGINT NOT NULL REFERENCES users(id),
    payment_method        VARCHAR(20) NOT NULL,
    subtotal              NUMERIC(12, 2) NOT NULL,
    discount_pct          NUMERIC(5, 2) NOT NULL DEFAULT 0,
    discount_amount       NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount_reason       VARCHAR(255),
    discount_approved_by  VARCHAR(120),
    vat_amount            NUMERIC(12, 2) NOT NULL,
    total_amount          NUMERIC(12, 2) NOT NULL,
    bill_date             DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bill_items (
    id              BIGSERIAL PRIMARY KEY,
    bill_id         BIGINT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    product_id      BIGINT NOT NULL REFERENCES products(id),
    sku_snapshot    VARCHAR(50) NOT NULL,
    name_snapshot   VARCHAR(200) NOT NULL,
    qty             INT NOT NULL,
    unit_price      NUMERIC(12, 2) NOT NULL,
    warranty_months INT NOT NULL DEFAULT 0
);

CREATE TABLE sold_serials (
    id              BIGSERIAL PRIMARY KEY,
    bill_item_id    BIGINT NOT NULL REFERENCES bill_items(id) ON DELETE CASCADE,
    product_id      BIGINT NOT NULL REFERENCES products(id),
    customer_id     BIGINT REFERENCES customers(id),
    serial_number   VARCHAR(100) NOT NULL UNIQUE,
    warranty_start  DATE NOT NULL,
    warranty_end    DATE NOT NULL
);

CREATE TABLE discount_requests (
    id              BIGSERIAL PRIMARY KEY,
    bill_ref        VARCHAR(40),
    label           VARCHAR(120) NOT NULL,
    customer_name   VARCHAR(160),
    bill_subtotal   NUMERIC(12, 2) NOT NULL,
    discount_pct    NUMERIC(5, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) NOT NULL,
    reason          VARCHAR(255) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    requested_by_id BIGINT NOT NULL REFERENCES users(id),
    decided_by_id   BIGINT REFERENCES users(id),
    decided_at      TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reorder_recommendations (
    id              BIGSERIAL PRIMARY KEY,
    product_id      BIGINT NOT NULL REFERENCES products(id),
    recommended_qty INT NOT NULL,
    priority        VARCHAR(20) NOT NULL DEFAULT 'HIGH',
    supplier_name   VARCHAR(160),
    note            TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED',
    requested_by_id BIGINT NOT NULL REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE damage_reports (
    id              BIGSERIAL PRIMARY KEY,
    product_id      BIGINT NOT NULL REFERENCES products(id),
    serial_number   VARCHAR(100) NOT NULL,
    reason          VARCHAR(255) NOT NULL,
    supplier_name   VARCHAR(160) NOT NULL,
    rma_number      VARCHAR(60),
    status          VARCHAR(30) NOT NULL DEFAULT 'NOT_RAISED',
    logged_by_id    BIGINT NOT NULL REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE business_notes (
    id              BIGSERIAL PRIMARY KEY,
    author_id       BIGINT NOT NULL REFERENCES users(id),
    note_type       VARCHAR(30) NOT NULL DEFAULT 'SHIFT_NOTE',
    body            TEXT NOT NULL,
    pinned          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE email_alert_logs (
    id              BIGSERIAL PRIMARY KEY,
    recipient_email VARCHAR(160) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    alert_type      VARCHAR(40) NOT NULL DEFAULT 'LOW_STOCK',
    product_id      BIGINT REFERENCES products(id),
    stock_snapshot  INT,
    delivery_status VARCHAR(20) NOT NULL DEFAULT 'DELIVERED',
    sent_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_bills_date ON bills(bill_date);
CREATE INDEX idx_sold_serials_customer ON sold_serials(customer_id);
CREATE INDEX idx_discount_requests_status ON discount_requests(status);
