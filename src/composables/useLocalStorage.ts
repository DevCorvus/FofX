import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

export function useLocalStorage<T>(key: string, initialValue: T): Ref<T> {
  const storedValue = (() => {
    try {
      const item = localStorage.getItem(key)

      if (!item) {
        localStorage.setItem(key, JSON.stringify(initialValue))
      }

      return item ? JSON.parse(item) : initialValue
    } catch (err) {
      console.error('Error reading from LocalStorage:', err)
      return initialValue
    }
  })()

  const value = ref(storedValue)

  watch(
    value,
    (newValue) => {
      try {
        localStorage.setItem(key, JSON.stringify(newValue))
      } catch (err) {
        console.error('Error saving to LocalStorage:', err)
      }
    },
    { deep: true },
  )

  const handleLocalStorageChange = (e: StorageEvent) => {
    if (e.key === key && e.storageArea === localStorage) {
      try {
        const newValue = e.newValue ? JSON.parse(e.newValue) : initialValue
        value.value = newValue
      } catch (err) {
        console.error('Error parsing StorageEvent value:', err)
      }
    }
  }

  onMounted(() => {
    window.addEventListener('storage', handleLocalStorageChange)
  })

  onUnmounted(() => {
    window.removeEventListener('storage', handleLocalStorageChange)
  })

  return value
}
