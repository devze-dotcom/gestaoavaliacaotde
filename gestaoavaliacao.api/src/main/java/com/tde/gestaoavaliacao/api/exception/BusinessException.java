package com.tde.gestaoavaliacao.api.exception;

public class BusinessException extends RuntimeException {

    private static final long serialVersionUID = 1L;
//f
    public BusinessException(String message) {
        super(message);
    }
}
