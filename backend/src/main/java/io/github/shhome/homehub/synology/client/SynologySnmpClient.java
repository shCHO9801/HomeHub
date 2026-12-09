package io.github.shhome.homehub.synology.client;

import io.github.shhome.homehub.synology.client.dto.SnmpStorageItemData;
import io.github.shhome.homehub.synology.client.dto.SnmpSystemData;
import io.github.shhome.homehub.synology.client.dto.SnmpVolumeData;
import io.github.shhome.homehub.synology.client.dto.SynologySnmpSnapshot;
import io.github.shhome.homehub.synology.config.SynologySnmpProperties;
import lombok.RequiredArgsConstructor;
import org.snmp4j.PDU;
import org.snmp4j.ScopedPDU;
import org.snmp4j.Snmp;
import org.snmp4j.UserTarget;
import org.snmp4j.smi.Integer32;
import org.snmp4j.smi.OID;
import org.snmp4j.smi.UdpAddress;
import org.snmp4j.smi.VariableBinding;
import org.snmp4j.util.DefaultPDUFactory;
import org.snmp4j.util.TableEvent;
import org.snmp4j.util.TableUtils;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "homehub.synology.snmp",
        name = "enabled",
        havingValue = "true"
)
public class SynologySnmpClient {

    private static final Pattern VOLUME_PATH_PATTERN =
            Pattern.compile("^/volume\\d+$");

    private static final OID[] VOLUME_COLUMNS = {
            new OID("1.3.6.1.2.1.25.2.3.1.3"),
            new OID("1.3.6.1.2.1.25.2.3.1.4"),
            new OID("1.3.6.1.2.1.25.2.3.1.5"),
            new OID("1.3.6.1.2.1.25.2.3.1.6")
    };

    private static final OID[] STORAGE_ITEM_COLUMNS = {
            new OID("1.3.6.1.4.1.6574.3.1.1.2"),
            new OID("1.3.6.1.4.1.6574.3.1.1.3")
    };

    private final Snmp snmp;
    private final UserTarget<UdpAddress> synologySnmpTarget;
    private final SynologySnmpProperties properties;

    public SynologySnmpSnapshot getSnapshot() {
        TableUtils tableUtils = new TableUtils(
                snmp,
                new DefaultPDUFactory(PDU.GETBULK)
        );

        return new SynologySnmpSnapshot(
                getVolumes(tableUtils),
                getStorageItems(tableUtils)
        );
    }

    public boolean isReachable() {
        var sysNameOid = new OID("1.3.6.1.2.1.1.5.0");
        var request = new ScopedPDU();
        request.setType(PDU.GET);
        request.add(new VariableBinding(sysNameOid));

        try {
            var event = snmp.send(request, synologySnmpTarget);
            var response = event == null ? null : event.getResponse();

            return response != null
                    && response.getType() == PDU.RESPONSE
                    && response.getErrorStatus() == PDU.noError
                    && response.size() == 1
                    && sysNameOid.equals(response.get(0).getOid())
                    && response.get(0).getVariable() instanceof org.snmp4j.smi.OctetString;
        } catch (java.io.IOException exception) {
            return false;
        }
    }

    public SnmpSystemData getSystemData() {
        var request = new ScopedPDU();
        request.setType(PDU.GET);

        request.add(new VariableBinding(new OID("1.3.6.1.4.1.6574.1.7.1.0")));
        request.add(new VariableBinding(new OID("1.3.6.1.4.1.6574.1.7.2.0")));
        request.add(new VariableBinding(new OID("1.3.6.1.4.1.6574.1.2.0")));

        try {
            var response = snmp.send(request, synologySnmpTarget).getResponse();

            if (response == null
                    || response.getType() != PDU.RESPONSE
                    || response.getErrorStatus() != PDU.noError) {
                return new SnmpSystemData(null, null, null);
            }

            return new SnmpSystemData(
                    readInteger(response, 0),
                    readInteger(response, 1),
                    readInteger(response, 2)
            );
        } catch (IOException exception) {
            return new SnmpSystemData(null, null, null);
        }
    }

    private Integer readInteger(PDU response, int index) {
        if (index >= response.size()) {
            return null;
        }

        return response.get(index).getVariable() instanceof Integer32 value
                ? value.getValue()
                : null;
    }

    private List<SnmpVolumeData> getVolumes(
            TableUtils tableUtils
    ) {
        List<TableEvent> events = tableUtils.getTable(
                synologySnmpTarget,
                VOLUME_COLUMNS,
                null,
                null,
                getTableTimeoutSeconds()
        );

        List<SnmpVolumeData> volumes =
                new ArrayList<>();

        for (TableEvent event : events) {
            VariableBinding[] columns =
                    getColumns(event, VOLUME_COLUMNS.length);

            String path =
                    columns[0].getVariable().toString();

            if (!VOLUME_PATH_PATTERN.matcher(path).matches()) {
                continue;
            }

            volumes.add(
                    new SnmpVolumeData(
                            path,
                            columns[1].getVariable().toLong(),
                            columns[2].getVariable().toLong(),
                            columns[3].getVariable().toLong()
                    )
            );
        }

        return List.copyOf(volumes);
    }

    private List<SnmpStorageItemData> getStorageItems(
            TableUtils tableUtils
    ) {
        List<TableEvent> events = tableUtils.getTable(
                synologySnmpTarget,
                STORAGE_ITEM_COLUMNS,
                null,
                null,
                getTableTimeoutSeconds()
        );

        List<SnmpStorageItemData> storageItems =
                new ArrayList<>();

        for (TableEvent event : events) {
            VariableBinding[] columns =
                    getColumns(
                            event,
                            STORAGE_ITEM_COLUMNS.length
                    );

            storageItems.add(
                    new SnmpStorageItemData(
                            columns[0]
                                    .getVariable()
                                    .toString(),
                            columns[1]
                                    .getVariable()
                                    .toInt()
                    )
            );
        }

        return List.copyOf(storageItems);
    }

    private VariableBinding[] getColumns(
            TableEvent event,
            int expectedColumnCount
    ) {
        if (event.isError()) {
            throw new IllegalStateException(
                    "Synology SNMP 테이블 조회에 실패했습니다."
                            + " status=" + event.getStatus()
                            + ", message=" + event.getErrorMessage()
            );
        }

        VariableBinding[] columns = event.getColumns();

        if (columns == null
                || columns.length != expectedColumnCount) {
            throw new IllegalStateException(
                    "Synology SNMP 응답 형식이 올바르지 않습니다."
            );
        }

        for (VariableBinding column : columns) {
            if (column == null
                    || column.getVariable() == null) {
                throw new IllegalStateException(
                        "Synology SNMP 응답 값이 누락되었습니다."
                );
            }
        }

        return columns;
    }

    private long getTableTimeoutSeconds() {
        long requestCount = properties.retries() + 1L;
        long timeoutMillis =
                properties.timeout().toMillis()
                        * requestCount;

        return Math.max(
                1L,
                (timeoutMillis + 999L) / 1_000L
        );
    }
}
