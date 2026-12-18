package com.scinar.horuseye.service;

import com.scinar.horuseye.dto.response.EquiblesMarketSnapshot;

public interface EquiblesMarketService {

    /**
     * Son başarılı Equibles görüntüsünü döndürür; hiç veri alınamadıysa veya API anahtarı
     * tanımlı değilse boş görüntü döner. Hata fırlatmaz.
     */
    EquiblesMarketSnapshot getSnapshot();
}
