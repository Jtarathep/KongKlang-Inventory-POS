package com.kongklang.repository;
import com.kongklang.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder,Long> {
    Optional<PurchaseOrder> findByStoreIdAndRequestKey(Long storeId,String requestKey);
    List<PurchaseOrder> findByStoreIdOrderByCreatedAtDesc(Long storeId);
    Optional<PurchaseOrder> findByIdAndStoreId(Long id,Long storeId);
    @Query(value="select * from purchase_orders where id=:id and store_id=:storeId for update", nativeQuery=true)
    Optional<PurchaseOrder> lockByIdAndStoreId(@Param("id") Long id,@Param("storeId") Long storeId);
}
