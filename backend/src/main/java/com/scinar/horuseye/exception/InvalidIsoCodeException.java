package com.scinar.horuseye.exception;

public class InvalidIsoCodeException extends RuntimeException {
    public InvalidIsoCodeException(String isoCode) {
        super("Geçersiz ISO ülke kodu: " + isoCode);
    }
}
