package com.hisab.repository;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.hisab.config.StorageProperties;
import com.hisab.domain.ExpenseEntry;
import com.hisab.domain.IncomeEntry;
import com.hisab.domain.Source;
import com.hisab.domain.SourceKind;
import com.hisab.domain.SubCategory;
import com.hisab.domain.Transaction;
import com.hisab.domain.TransactionType;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import org.springframework.stereotype.Repository;

/**
 * Thread-safe in-memory {@link LedgerRepository} backed by atomic Jackson JSON file snapshots.
 * <p>
 * Stores the true {@code Source -> List<SubCategory>} and {@code Source -> List<Transaction>}
 * OOP composition in memory and reconstructs validated domain objects on startup,
 * seamlessly migrating legacy JSON snapshots lacking sub-category metadata.
 */
@Repository
public class JsonLedgerRepository implements LedgerRepository {

    private final StorageProperties storageProperties;
    private final ObjectMapper objectMapper;
    private final ReentrantReadWriteLock lock;
    private final Map<String, Source> sourcesById;

    public JsonLedgerRepository(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
        this.objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        this.objectMapper.enable(SerializationFeature.INDENT_OUTPUT);
        this.lock = new ReentrantReadWriteLock();
        this.sourcesById = new LinkedHashMap<>();
    }

    @PostConstruct
    public void init() {
        loadFromDiskIfPresent();
    }

    @Override
    public List<Source> findAllSources() {
        lock.readLock().lock();
        try {
            List<Source> result = new ArrayList<>(sourcesById.size());
            for (Source source : sourcesById.values()) {
                result.add(copySourceGraph(source));
            }
            return result;
        } finally {
            lock.readLock().unlock();
        }
    }

    @Override
    public Optional<Source> findSourceById(String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        lock.readLock().lock();
        try {
            Source source = sourcesById.get(id.trim());
            return source == null ? Optional.empty() : Optional.of(copySourceGraph(source));
        } finally {
            lock.readLock().unlock();
        }
    }

    @Override
    public Source saveSource(Source source) {
        if (source == null) {
            throw new IllegalArgumentException("Source must not be null");
        }
        lock.writeLock().lock();
        try {
            ensureUniqueSourceNameLocked(source.getName(), source.getId());

            Source existing = sourcesById.get(source.getId());
            Source stored;
            if (existing != null) {
                if (existing.getKind() != source.getKind() && !existing.getTransactions().isEmpty()) {
                    throw new IllegalStateException(
                            "Cannot change kind of source '" + existing.getName()
                                    + "' while transactions are attached");
                }
                stored = new Source(
                        existing.getId(),
                        source.getName(),
                        source.getKind(),
                        source.getDescription());
                List<SubCategory> subSource = source.getSubCategories().isEmpty()
                        ? existing.getSubCategories()
                        : source.getSubCategories();
                for (SubCategory sub : subSource) {
                    stored.addSubCategory(copySubCategory(sub));
                }
                if (stored.getSubCategories().isEmpty()) {
                    stored.ensureDefaultSubCategory();
                }
                for (Transaction tx : existing.getTransactions()) {
                    stored.addTransaction(copyTransaction(tx));
                }
            } else {
                stored = copySourceGraph(source);
                if (stored.getSubCategories().isEmpty()) {
                    stored.ensureDefaultSubCategory();
                }
            }

            sourcesById.put(stored.getId(), stored);
            persistLocked();
            return copySourceGraph(stored);
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public void deleteSource(String id) {
        deleteSource(id, false);
    }

    @Override
    public void deleteSource(String id, boolean cascade) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        String trimmedId = id.trim();
        lock.writeLock().lock();
        try {
            Source existing = sourcesById.get(trimmedId);
            if (existing == null) {
                throw new NoSuchElementException("Source not found: " + trimmedId);
            }
            if (!cascade && !existing.getTransactions().isEmpty()) {
                throw new IllegalStateException(
                        "Cannot delete source '" + existing.getName()
                                + "' while it still contains " + existing.getEntryCount() + " transaction(s)");
            }
            sourcesById.remove(trimmedId);
            persistLocked();
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public SubCategory saveSubCategory(String sourceId, SubCategory subCategory) {
        if (sourceId == null || sourceId.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        if (subCategory == null) {
            throw new IllegalArgumentException("SubCategory must not be null");
        }
        String trimmedSourceId = sourceId.trim();
        lock.writeLock().lock();
        try {
            Source targetSource = sourcesById.get(trimmedSourceId);
            if (targetSource == null) {
                throw new NoSuchElementException("Source not found: " + trimmedSourceId);
            }
            if (!trimmedSourceId.equals(subCategory.getSourceId())) {
                throw new IllegalArgumentException(
                        "SubCategory sourceId '" + subCategory.getSourceId()
                                + "' does not match Source id '" + trimmedSourceId + "'");
            }

            Optional<SubCategory> existing = targetSource.findSubCategoryById(subCategory.getId());
            SubCategory stored;
            if (existing.isPresent()) {
                stored = targetSource.updateSubCategory(
                        subCategory.getId(),
                        subCategory.getName(),
                        subCategory.getDescription());
            } else {
                stored = copySubCategory(subCategory);
                targetSource.addSubCategory(stored);
            }
            persistLocked();
            return copySubCategory(stored);
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public void deleteSubCategory(String sourceId, String subCategoryId) {
        if (sourceId == null || sourceId.isBlank()) {
            throw new IllegalArgumentException("Source ID is required");
        }
        if (subCategoryId == null || subCategoryId.isBlank()) {
            throw new IllegalArgumentException("SubCategory ID is required");
        }
        String trimmedSourceId = sourceId.trim();
        String trimmedSubId = subCategoryId.trim();
        lock.writeLock().lock();
        try {
            Source targetSource = sourcesById.get(trimmedSourceId);
            if (targetSource == null) {
                throw new NoSuchElementException("Source not found: " + trimmedSourceId);
            }
            SubCategory targetSub = targetSource.findSubCategoryById(trimmedSubId)
                    .orElseThrow(() -> new NoSuchElementException("SubCategory not found: " + trimmedSubId));

            boolean hasAttachedEntries = targetSource.getTransactions().stream()
                    .anyMatch(tx -> trimmedSubId.equals(tx.getSubCategoryId()));

            if (hasAttachedEntries) {
                if (SubCategory.DEFAULT_NAME.equalsIgnoreCase(targetSub.getName())
                        && targetSource.getSubCategories().size() <= 1) {
                    throw new IllegalStateException(
                            "Cannot delete default 'General' sub-category while transactions reference it");
                }
                if (SubCategory.DEFAULT_NAME.equalsIgnoreCase(targetSub.getName())) {
                    throw new IllegalStateException(
                            "Cannot delete 'General' sub-category while transactions still reference it");
                }
                SubCategory fallback = targetSource.ensureDefaultSubCategory();
                targetSource.reassignTransactionsSubCategory(trimmedSubId, fallback);
            }

            targetSource.removeSubCategory(trimmedSubId);
            if (targetSource.getSubCategories().isEmpty()) {
                targetSource.ensureDefaultSubCategory();
            }
            persistLocked();
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public List<Transaction> findAllTransactions() {
        lock.readLock().lock();
        try {
            List<Transaction> result = new ArrayList<>();
            for (Source source : sourcesById.values()) {
                for (Transaction tx : source.getTransactions()) {
                    result.add(copyTransaction(tx));
                }
            }
            return result;
        } finally {
            lock.readLock().unlock();
        }
    }

    @Override
    public Optional<Transaction> findTransactionById(String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        String trimmedId = id.trim();
        lock.readLock().lock();
        try {
            for (Source source : sourcesById.values()) {
                for (Transaction tx : source.getTransactions()) {
                    if (tx.getId().equals(trimmedId)) {
                        return Optional.of(copyTransaction(tx));
                    }
                }
            }
            return Optional.empty();
        } finally {
            lock.readLock().unlock();
        }
    }

    @Override
    public Transaction saveTransaction(Transaction transaction) {
        if (transaction == null) {
            throw new IllegalArgumentException("Transaction must not be null");
        }
        lock.writeLock().lock();
        try {
            Source targetSource = sourcesById.get(transaction.getSourceId());
            if (targetSource == null) {
                throw new NoSuchElementException("Source not found: " + transaction.getSourceId());
            }
            if (!transaction.getType().name().equals(targetSource.getKind().name())) {
                throw new IllegalArgumentException(
                        "Transaction type " + transaction.getType()
                                + " does not match target source kind " + targetSource.getKind());
            }

            for (Source candidate : sourcesById.values()) {
                candidate.removeTransaction(transaction.getId());
            }

            Transaction copy = copyTransaction(transaction);
            targetSource.addTransaction(copy);
            persistLocked();
            return copyTransaction(copy);
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public void deleteTransaction(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Transaction ID is required");
        }
        String trimmedId = id.trim();
        lock.writeLock().lock();
        try {
            boolean removed = false;
            for (Source source : sourcesById.values()) {
                if (source.removeTransaction(trimmedId)) {
                    removed = true;
                    break;
                }
            }
            if (!removed) {
                throw new NoSuchElementException("Transaction not found: " + trimmedId);
            }
            persistLocked();
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public void replaceAll(List<Source> sources, List<Transaction> transactions) {
        lock.writeLock().lock();
        try {
            Map<String, Source> nextMap = new LinkedHashMap<>();
            if (sources != null) {
                for (Source src : sources) {
                    Source copy = new Source(src.getId(), src.getName(), src.getKind(), src.getDescription());
                    for (Source existing : nextMap.values()) {
                        if (existing.getName().equalsIgnoreCase(copy.getName())) {
                            throw new IllegalStateException("Duplicate source name: " + copy.getName());
                        }
                    }
                    for (SubCategory sub : src.getSubCategories()) {
                        copy.addSubCategory(copySubCategory(sub));
                    }
                    if (copy.getSubCategories().isEmpty()) {
                        copy.ensureDefaultSubCategory();
                    }
                    nextMap.put(copy.getId(), copy);
                }
            }
            if (transactions != null) {
                for (Transaction tx : transactions) {
                    Source owner = nextMap.get(tx.getSourceId());
                    if (owner == null) {
                        throw new NoSuchElementException("Source not found: " + tx.getSourceId());
                    }
                    owner.addTransaction(copyTransaction(tx));
                }
            }
            sourcesById.clear();
            sourcesById.putAll(nextMap);
            persistLocked();
        } finally {
            lock.writeLock().unlock();
        }
    }

    @Override
    public boolean isEmpty() {
        lock.readLock().lock();
        try {
            return sourcesById.isEmpty();
        } finally {
            lock.readLock().unlock();
        }
    }

    private void ensureUniqueSourceNameLocked(String name, String currentId) {
        for (Source existing : sourcesById.values()) {
            if (!existing.getId().equals(currentId)
                    && existing.getName().equalsIgnoreCase(name.trim())) {
                throw new IllegalStateException("A source named '" + name.trim() + "' already exists");
            }
        }
    }

    private Optional<Path> resolveStoragePath() {
        String file = storageProperties.getFile();
        if (file == null || file.isBlank()
                || "none".equalsIgnoreCase(file.trim())
                || ":memory:".equalsIgnoreCase(file.trim())) {
            return Optional.empty();
        }
        return Optional.of(Path.of(file.trim()));
    }

    private void loadFromDiskIfPresent() {
        Optional<Path> pathOpt = resolveStoragePath();
        if (pathOpt.isEmpty()) {
            return;
        }
        Path path = pathOpt.get();
        if (!Files.exists(path)) {
            return;
        }
        lock.writeLock().lock();
        try {
            if (Files.size(path) == 0L) {
                return;
            }
            LedgerSnapshot snapshot = objectMapper.readValue(path.toFile(), LedgerSnapshot.class);
            Map<String, Source> loaded = new LinkedHashMap<>();
            if (snapshot.getSources() != null) {
                for (SourceRecord record : snapshot.getSources()) {
                    Source source = new Source(
                            record.getId(),
                            record.getName(),
                            record.getKind(),
                            record.getDescription());
                    if (record.getSubCategories() != null) {
                        for (SubCategoryRecord subRec : record.getSubCategories()) {
                            source.addSubCategory(new SubCategory(
                                    subRec.getId(),
                                    subRec.getName(),
                                    source.getId(),
                                    subRec.getDescription()));
                        }
                    }
                    if (source.getSubCategories().isEmpty()) {
                        source.ensureDefaultSubCategory();
                    }
                    loaded.put(source.getId(), source);
                }
            }
            if (snapshot.getTransactions() != null) {
                for (TransactionRecord record : snapshot.getTransactions()) {
                    Transaction tx = instantiateTransaction(record);
                    Source owner = loaded.get(tx.getSourceId());
                    if (owner == null) {
                        throw new IllegalStateException(
                                "Corrupt ledger snapshot: missing source " + tx.getSourceId());
                    }
                    owner.addTransaction(tx);
                }
            }
            sourcesById.clear();
            sourcesById.putAll(loaded);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to load ledger JSON from " + path, ex);
        } finally {
            lock.writeLock().unlock();
        }
    }

    private void persistLocked() {
        Optional<Path> pathOpt = resolveStoragePath();
        if (pathOpt.isEmpty()) {
            return;
        }
        Path target = pathOpt.get().toAbsolutePath();
        Path parent = target.getParent();
        Path tempFile = null;
        try {
            if (parent != null) {
                Files.createDirectories(parent);
            }
            LedgerSnapshot snapshot = toSnapshotLocked();
            tempFile = (parent != null)
                    ? Files.createTempFile(parent, "hisab-ledger-", ".tmp")
                    : Files.createTempFile("hisab-ledger-", ".tmp");
            objectMapper.writeValue(tempFile.toFile(), snapshot);
            try {
                Files.move(tempFile, target,
                        StandardCopyOption.REPLACE_EXISTING,
                        StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(tempFile, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist ledger JSON to " + target, ex);
        } finally {
            if (tempFile != null) {
                try {
                    Files.deleteIfExists(tempFile);
                } catch (IOException ignored) {
                    // Best-effort cleanup of temp file.
                }
            }
        }
    }

    private LedgerSnapshot toSnapshotLocked() {
        List<SourceRecord> sourceRecords = new ArrayList<>();
        List<TransactionRecord> transactionRecords = new ArrayList<>();
        for (Source source : sourcesById.values()) {
            List<SubCategoryRecord> subRecords = new ArrayList<>();
            for (SubCategory sub : source.getSubCategories()) {
                subRecords.add(new SubCategoryRecord(sub.getId(), sub.getName(), sub.getDescription()));
            }
            sourceRecords.add(new SourceRecord(
                    source.getId(),
                    source.getName(),
                    source.getKind(),
                    source.getDescription(),
                    subRecords));
            for (Transaction tx : source.getTransactions()) {
                transactionRecords.add(new TransactionRecord(
                        tx.getId(),
                        tx.getAmount(),
                        tx.getDate(),
                        tx.getNote(),
                        tx.getSourceId(),
                        tx.getSubCategoryId(),
                        tx.getSubCategoryName(),
                        tx.getType()));
            }
        }
        return new LedgerSnapshot(sourceRecords, transactionRecords);
    }

    private static Source copySourceGraph(Source source) {
        Source copy = new Source(source.getId(), source.getName(), source.getKind(), source.getDescription());
        for (SubCategory sub : source.getSubCategories()) {
            copy.addSubCategory(copySubCategory(sub));
        }
        for (Transaction tx : source.getTransactions()) {
            copy.addTransaction(copyTransaction(tx));
        }
        return copy;
    }

    private static SubCategory copySubCategory(SubCategory sub) {
        return new SubCategory(sub.getId(), sub.getName(), sub.getSourceId(), sub.getDescription());
    }

    private static Transaction copyTransaction(Transaction tx) {
        if (tx instanceof IncomeEntry) {
            return new IncomeEntry(
                    tx.getId(),
                    tx.getAmount(),
                    tx.getDate(),
                    tx.getNote(),
                    tx.getSourceId(),
                    tx.getSubCategoryId(),
                    tx.getSubCategoryName());
        }
        if (tx instanceof ExpenseEntry) {
            return new ExpenseEntry(
                    tx.getId(),
                    tx.getAmount(),
                    tx.getDate(),
                    tx.getNote(),
                    tx.getSourceId(),
                    tx.getSubCategoryId(),
                    tx.getSubCategoryName());
        }
        return tx.getType() == TransactionType.INCOME
                ? new IncomeEntry(
                        tx.getId(),
                        tx.getAmount(),
                        tx.getDate(),
                        tx.getNote(),
                        tx.getSourceId(),
                        tx.getSubCategoryId(),
                        tx.getSubCategoryName())
                : new ExpenseEntry(
                        tx.getId(),
                        tx.getAmount(),
                        tx.getDate(),
                        tx.getNote(),
                        tx.getSourceId(),
                        tx.getSubCategoryId(),
                        tx.getSubCategoryName());
    }

    private static Transaction instantiateTransaction(TransactionRecord record) {
        if (record.getType() == null) {
            throw new IllegalArgumentException("Transaction type is required in ledger snapshot");
        }
        return record.getType() == TransactionType.INCOME
                ? new IncomeEntry(
                        record.getId(),
                        record.getAmount(),
                        record.getDate(),
                        record.getNote(),
                        record.getSourceId(),
                        record.getSubCategoryId(),
                        record.getSubCategoryName())
                : new ExpenseEntry(
                        record.getId(),
                        record.getAmount(),
                        record.getDate(),
                        record.getNote(),
                        record.getSourceId(),
                        record.getSubCategoryId(),
                        record.getSubCategoryName());
    }

    private static class LedgerSnapshot {
        private List<SourceRecord> sources;
        private List<TransactionRecord> transactions;

        public LedgerSnapshot() {
        }

        public LedgerSnapshot(List<SourceRecord> sources, List<TransactionRecord> transactions) {
            this.sources = sources;
            this.transactions = transactions;
        }

        public List<SourceRecord> getSources() {
            return sources;
        }

        public void setSources(List<SourceRecord> sources) {
            this.sources = sources;
        }

        public List<TransactionRecord> getTransactions() {
            return transactions;
        }

        public void setTransactions(List<TransactionRecord> transactions) {
            this.transactions = transactions;
        }
    }

    private static class SourceRecord {
        private String id;
        private String name;
        private SourceKind kind;
        private String description;
        private List<SubCategoryRecord> subCategories;

        public SourceRecord() {
        }

        public SourceRecord(
                String id,
                String name,
                SourceKind kind,
                String description,
                List<SubCategoryRecord> subCategories) {
            this.id = id;
            this.name = name;
            this.kind = kind;
            this.description = description;
            this.subCategories = subCategories;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public SourceKind getKind() {
            return kind;
        }

        public void setKind(SourceKind kind) {
            this.kind = kind;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public List<SubCategoryRecord> getSubCategories() {
            return subCategories;
        }

        public void setSubCategories(List<SubCategoryRecord> subCategories) {
            this.subCategories = subCategories;
        }
    }

    private static class SubCategoryRecord {
        private String id;
        private String name;
        private String description;

        public SubCategoryRecord() {
        }

        public SubCategoryRecord(String id, String name, String description) {
            this.id = id;
            this.name = name;
            this.description = description;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }
    }

    private static class TransactionRecord {
        private String id;
        private BigDecimal amount;
        private LocalDate date;
        private String note;
        private String sourceId;
        private String subCategoryId;
        private String subCategoryName;
        private TransactionType type;

        public TransactionRecord() {
        }

        public TransactionRecord(
                String id,
                BigDecimal amount,
                LocalDate date,
                String note,
                String sourceId,
                String subCategoryId,
                String subCategoryName,
                TransactionType type) {
            this.id = id;
            this.amount = amount;
            this.date = date;
            this.note = note;
            this.sourceId = sourceId;
            this.subCategoryId = subCategoryId;
            this.subCategoryName = subCategoryName;
            this.type = type;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public BigDecimal getAmount() {
            return amount;
        }

        public void setAmount(BigDecimal amount) {
            this.amount = amount;
        }

        public LocalDate getDate() {
            return date;
        }

        public void setDate(LocalDate date) {
            this.date = date;
        }

        public String getNote() {
            return note;
        }

        public void setNote(String note) {
            this.note = note;
        }

        public String getSourceId() {
            return sourceId;
        }

        public void setSourceId(String sourceId) {
            this.sourceId = sourceId;
        }

        public String getSubCategoryId() {
            return subCategoryId;
        }

        public void setSubCategoryId(String subCategoryId) {
            this.subCategoryId = subCategoryId;
        }

        public String getSubCategoryName() {
            return subCategoryName;
        }

        public void setSubCategoryName(String subCategoryName) {
            this.subCategoryName = subCategoryName;
        }

        public TransactionType getType() {
            return type;
        }

        public void setType(TransactionType type) {
            this.type = type;
        }
    }
}
