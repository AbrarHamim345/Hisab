package com.hisab.repository;

import com.hisab.domain.Source;
import com.hisab.domain.Transaction;
import java.util.List;
import java.util.Optional;

/**
 * Pure OOP repository abstraction over {@link Source} and {@link Transaction} aggregates.
 */
public interface LedgerRepository {

    List<Source> findAllSources();

    Optional<Source> findSourceById(String id);

    Source saveSource(Source source);

    void deleteSource(String id);

    List<Transaction> findAllTransactions();

    Optional<Transaction> findTransactionById(String id);

    Transaction saveTransaction(Transaction transaction);

    void deleteTransaction(String id);

    void replaceAll(List<Source> sources, List<Transaction> transactions);

    boolean isEmpty();
}
