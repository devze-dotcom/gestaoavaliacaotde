package com.tde.gestaoavaliacao.api.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Resposta de mensagem da API")
public class MessageResponseDTO {

    @Schema(description = "Mensagem informativa", example = "Utilizador inativado com sucesso.")
    private String mensagem;

    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss")
    @Schema(description = "Data e hora da resposta")
    private LocalDateTime timestamp;

    public MessageResponseDTO() {
        this.timestamp = LocalDateTime.now();
    }

    public MessageResponseDTO(String mensagem) {
        this.mensagem = mensagem;
        this.timestamp = LocalDateTime.now();
    }

    public String getMensagem() {
        return mensagem;
    }

    public void setMensagem(String mensagem) {
        this.mensagem = mensagem;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }
}
