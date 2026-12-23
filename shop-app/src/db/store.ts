// Low-level storage for the app. Everything lives in the browser (IndexedDB),
// so the app works offline and needs no server.

export const storeNames = [
  "products",
  "sales",
  "inventoryCategories",
  "inventoryItems",
  "expenseCategories",
  "expenses",
  "meta",
] as const

export type StoreName = typeof storeNames[number]

export type Row = { id: string }

type StoreBatchEntry = {
  name: StoreName
  value: Row
}

export type Store = {
  getAll<T extends Row>(name: StoreName): Promise<T[]>
  get<T extends Row>(name: StoreName, id: string): Promise<T | undefined>
  put(name: StoreName, value: Row): Promise<void>
  remove(name: StoreName, id: string): Promise<void>
  putMany(name: StoreName, values: Row[]): Promise<void>
  // Save several rows (possibly in different tables) as one all-or-nothing step.
  putBatch(entries: StoreBatchEntry[]): Promise<void>
  // Replace everything at once: either all of it is saved or none of it.
  replaceAll(data: Partial<Record<StoreName, Row[]>>): Promise<void>
}

const databaseName = "cherry-water"

// Raise this only when a new table is added. A device that has opened a higher
// version cannot go back to a lower one, so settings are kept in "meta" instead of
// in a table of their own.
const databaseVersion = 1

// Open the database and create the object stores the first time.

function openDatabase(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, version)

    request.onupgradeneeded = () => {
      for (const name of storeNames) {
        if (!request.result.objectStoreNames.contains(name)) {
          request.result.createObjectStore(name, { keyPath: "id" })
        }
      }
    }

    request.onsuccess = () => resolve(request.result)

    request.onerror = () => {
      // A newer version of the app was used on this device and then taken back.
      // Its tables include the ones we need, so open the data as it is.
      if (request.error?.name === "VersionError" && version !== undefined) {
        resolve(openDatabase())

        return
      }

      reject(request.error ?? new Error("Could not open local storage."))
    }
  })
}

// Turn an IndexedDB request into a promise.

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)

    request.onerror = () =>
      reject(request.error ?? new Error("Local storage request failed."))
  })
}

// Resolve once a transaction has been fully written to disk.

function finished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()

    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not save to local storage."))

    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Saving was cancelled."))
  })
}

// Create the real store used in the browser.

export function createIndexedDbStore(): Store {
  let opened: Promise<IDBDatabase> | null = null

  const database = () =>
    (opened ??= openDatabase(databaseVersion).then((db) => {
      // A newer version of the app is updating the data from another tab. Let go of
      // it, otherwise that update would wait forever. The next use opens it again.
      db.onversionchange = () => {
        db.close()

        opened = null
      }

      return db
    }))

  return {
    async getAll<T extends Row,>(name: StoreName) {
      const db = await database()

      return result(
        db.transaction(name, "readonly").objectStore(name).getAll(),
      ) as Promise<T[]>
    },

    async get<T extends Row,>(name: StoreName, id: string) {
      const db = await database()

      return result(
        db.transaction(name, "readonly").objectStore(name).get(id),
      ) as Promise<T | undefined>
    },

    async put(name, value) {
      const db = await database()

      const transaction = db.transaction(name, "readwrite")

      transaction.objectStore(name).put(value)

      await finished(transaction)
    },

    async remove(name, id) {
      const db = await database()

      const transaction = db.transaction(name, "readwrite")

      transaction.objectStore(name).delete(id)

      await finished(transaction)
    },

    async putMany(name, values) {
      const db = await database()

      const transaction = db.transaction(name, "readwrite")

      values.forEach((value) => transaction.objectStore(name).put(value))

      await finished(transaction)
    },

    async putBatch(entries) {
      const db = await database()

      const transaction = db.transaction(
        [...new Set(entries.map((entry) => entry.name))],
        "readwrite",
      )

      entries.forEach(({ name, value }) =>
        transaction.objectStore(name).put(value),
      )

      await finished(transaction)
    },

    async replaceAll(data) {
      const db = await database()

      const transaction = db.transaction([...storeNames], "readwrite")

      for (const name of storeNames) {
        const objectStore = transaction.objectStore(name)

        objectStore.clear()
        ;(data[name] ?? []).forEach((value) => objectStore.put(value))
      }

      await finished(transaction)
    },
  }
}

// Keep data in memory only. Used if the browser blocks storage, and in tests.

export function createMemoryStore(): Store {
  const tables = new Map<StoreName, Map<string, Row>>(
    storeNames.map((name) => [name, new Map()]),
  )

  return {
    async getAll<T extends Row,>(name: StoreName) {
      return [...tables.get(name)!.values()].map((row) =>
        structuredClone(row),
      ) as T[]
    },

    async get<T extends Row,>(name: StoreName, id: string) {
      const row = tables.get(name)!.get(id)

      return row ? structuredClone(row) as T : undefined
    },

    async put(name, value) {
      tables.get(name)!.set(value.id, structuredClone(value))
    },

    async remove(name, id) {
      tables.get(name)!.delete(id)
    },

    async putMany(name, values) {
      values.forEach((value) =>
        tables.get(name)!.set(value.id, structuredClone(value)),
      )
    },

    async putBatch(entries) {
      entries.forEach(({ name, value }) =>
        tables.get(name)!.set(value.id, structuredClone(value)),
      )
    },

    async replaceAll(data) {
      for (const name of storeNames) {
        const table = tables.get(name)!

        table.clear()
        ;(data[name] ?? []).forEach((value) =>
          table.set(value.id, structuredClone(value)),
        )
      }
    },
  }
}
