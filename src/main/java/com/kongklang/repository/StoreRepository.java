package com.kongklang.repository;

import com.kongklang.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoreRepository extends JpaRepository<Store, Long> {

    // Plain FOR UPDATE works on both MySQL and TiDB; TiDB cannot lock Hibernate table aliases.
    @org.springframework.data.jpa.repository.Query(value="select * from stores where id=:id for update", nativeQuery=true)
    Optional<Store> lockById(@org.springframework.data.repository.query.Param("id") Long id);

    Optional<Store> findByStoreCode(String storeCode);

    Optional<Store> findByStoreCodeAndActiveTrue(String storeCode);

    List<Store> findAllByOrderByCreatedAtDesc();

    boolean existsByStoreCode(String storeCode);
}
