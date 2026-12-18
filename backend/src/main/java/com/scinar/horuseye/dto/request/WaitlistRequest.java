package com.scinar.horuseye.dto.request;

import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.io.IOException;

/**
 * POST /api/v1/waitlist istek sözleşmesi (docs/API_CONTRACT_PLANS.md §3).
 */
public record WaitlistRequest(
        @NotBlank(message = "email zorunludur")
        @Email(message = "geçerli bir e-posta adresi giriniz")
        @Size(max = 254, message = "email en fazla 254 karakter olabilir")
        String email,

        @NotBlank(message = "plan zorunludur")
        @Pattern(regexp = "PRO|TEAM", message = "plan PRO veya TEAM olmalıdır")
        String plan,

        @NotBlank(message = "locale zorunludur")
        @Pattern(regexp = "tr|en", message = "locale tr veya en olmalıdır")
        String locale,

        @AssertTrue(message = "consent true olmalıdır")
        @JsonSetter(nulls = Nulls.FAIL)
        @JsonDeserialize(using = ConsentDeserializer.class)
        boolean consent
) {
    static final class ConsentDeserializer extends JsonDeserializer<Boolean> {
        @Override
        public Boolean deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.hasToken(JsonToken.VALUE_TRUE)) {
                return true;
            }
            if (parser.hasToken(JsonToken.VALUE_FALSE)) {
                return false;
            }
            return context.reportInputMismatch(Boolean.class, "consent must be a JSON boolean");
        }
    }
}
