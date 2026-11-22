package br.school.cesar.carcesar.financeiro.infraestrutura;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface RegistrosJpa extends JpaRepository<RelatorioJpa, Long> {
    Optional<RelatorioJpa> findFirstByDonoOrderByIdDesc(java.util.UUID dono);
}
