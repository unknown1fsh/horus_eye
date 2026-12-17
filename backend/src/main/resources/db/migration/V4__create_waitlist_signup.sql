-- =============================================================
-- V4 — Waitlist signups (Pro / Team bekleme listesi)
-- =============================================================
-- E-posta küçük harfe çevrilerek saklanır; aynı e-posta + plan
-- tekrar gönderildiğinde yeni kayıt oluşmaz (case-insensitive unique).
-- IP adresi saklanmaz. consent_at = KVKK açık rıza zamanı.
-- =============================================================

CREATE TABLE IF NOT EXISTS waitlist_signup (
    id          BIGSERIAL    PRIMARY KEY,
    email       VARCHAR(254) NOT NULL,
    plan        VARCHAR(16)  NOT NULL,
    locale      VARCHAR(8)   NOT NULL,
    consent_at  TIMESTAMPTZ  NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_waitlist_signup_email_plan
    ON waitlist_signup (lower(email), plan);
