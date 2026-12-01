package com.kongklang.repository;
import com.kongklang.entity.ApInvoice;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface ApInvoiceRepository extends JpaRepository<ApInvoice,Long> {
    java.util.Optional<ApInvoice> findByInventoryOperationIdAndStoreId(Long operationId,Long storeId);
    boolean existsByStoreIdAndSupplierIdAndVendorNumber(Long storeId,Long supplierId,String vendorNumber);
    List<ApInvoice> findByStoreIdOrderByCreatedAtDesc(Long storeId);
    Optional<ApInvoice> findByReceiptIdAndStoreId(Long receiptId,Long storeId);
    @Query(value="select * from ap_invoices where id=:id and store_id=:storeId for update", nativeQuery=true)
    Optional<ApInvoice> lockByIdAndStoreId(@Param("id") Long id,@Param("storeId") Long storeId);
}
