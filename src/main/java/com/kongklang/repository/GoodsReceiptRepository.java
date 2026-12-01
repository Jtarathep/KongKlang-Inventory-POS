package com.kongklang.repository;
import com.kongklang.entity.GoodsReceipt;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt,Long> {
    List<GoodsReceipt> findByStoreIdOrderByReceivedAtDesc(Long storeId);
    Optional<GoodsReceipt> findByStoreIdAndRequestKey(Long storeId,String requestKey);
    Optional<GoodsReceipt> findByIdAndStoreId(Long id,Long storeId);
    @Query(value="select * from goods_receipts where id=:id and store_id=:storeId for update", nativeQuery=true)
    Optional<GoodsReceipt> lockByIdAndStoreId(@Param("id") Long id,@Param("storeId") Long storeId);
}
