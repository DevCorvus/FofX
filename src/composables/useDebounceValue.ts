import { watch, type Ref, ref } from 'vue'

export function useDebounceValue<T>(v: Ref<T>, ms: number = 500) {
  let timeoutId: number | undefined
  const debouncedValue = ref(v.value)

  watch(v, (newValue) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      debouncedValue.value = newValue
    }, ms)
  })

  return debouncedValue
}
