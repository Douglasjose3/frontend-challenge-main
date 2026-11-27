import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { api, getSession } from './api'

export function useFavorite(nftId: string, onLogin: () => void) {
  const client = useQueryClient()
  const { data: session } = useQuery({ queryKey: ['session'], queryFn: getSession })
  const queryKey = ['favorites', session?.user.id]
  const { data = [] } = useQuery({
    queryKey,
    enabled: Boolean(session),
    queryFn: async () => (await api.get<string[]>('/favorites')).data,
  })
  const liked = data.includes(nftId)
  const mutation = useMutation({
    mutationKey: ['favorites', nftId],
    mutationFn: async (selected: boolean) => {
      if (selected) await api.put(`/favorites/${nftId}`)
      else await api.delete(`/favorites/${nftId}`)
    },
    onMutate: async (selected) => {
      await client.cancelQueries({ queryKey })
      client.setQueryData<string[]>(queryKey, (ids = []) =>
        selected ? [...new Set([...ids, nftId])] : ids.filter((id) => id !== nftId))
    },
    onError: (error, selected) => {
      client.setQueryData<string[]>(queryKey, (ids = []) =>
        selected ? ids.filter((id) => id !== nftId) : [...new Set([...ids, nftId])])
      if (isAxiosError(error) && error.response?.status === 401) onLogin()
    },
    onSettled: () => client.invalidateQueries({ queryKey }),
  })

  function toggleFavorite() {
    if (!session) onLogin()
    else if (!mutation.isPending) mutation.mutate(!liked)
  }

  return {
    liked,
    toggleFavorite,
    favoriteError: mutation.isError ? 'Não foi possível atualizar os favoritos. Tente novamente.' : '',
  }
}
