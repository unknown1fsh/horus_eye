package com.scinar.horuseye.repository;

import com.scinar.horuseye.entity.WaitlistSignup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface WaitlistSignupRepository extends JpaRepository<WaitlistSignup, Long> {

    @Query("""
            SELECT CASE WHEN COUNT(w) > 0 THEN true ELSE false END
            FROM WaitlistSignup w
            WHERE LOWER(w.email) = LOWER(:email) AND w.plan = :plan
            """)
    boolean existsByEmailIgnoreCaseAndPlan(@Param("email") String email, @Param("plan") String plan);

    /**
     * Unique (lower(email), plan) indeksi sayesinde tekrar kayıt yeni satır oluşturmaz.
     * Dönen değer eklenen satır sayısıdır (0 veya 1).
     */
    @Modifying
    @Query(value = """
            INSERT INTO waitlist_signup (email, plan, locale, consent_at)
            VALUES (:email, :plan, :locale, :consentAt)
            ON CONFLICT (lower(email), plan) DO NOTHING
            """, nativeQuery = true)
    int insertIfAbsent(@Param("email") String email,
                       @Param("plan") String plan,
                       @Param("locale") String locale,
                       @Param("consentAt") Instant consentAt);
}
