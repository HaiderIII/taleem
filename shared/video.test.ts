import { describe, expect, it } from 'vitest'
import { idVideo } from './video'

describe('idVideo', () => {
  it('reconnaît les liens YouTube, même copiés depuis le téléphone', () => {
    for (const l of ['https://www.youtube.com/watch?v=eMn43As24Bo', 'https://youtu.be/eMn43As24Bo?si=abc&t=30', 'm.youtube.com/watch?list=PL1&v=eMn43As24Bo',
      ' https://youtube.com/shorts/eMn43As24Bo ', 'https://www.youtube.com/live/eMn43As24Bo?feature=share']) expect(idVideo(l)).toBe('eMn43As24Bo')
  })
  it('refuse le reste', () => {
    for (const l of ['', 'EGO', null, 'https://vimeo.com/123', 'https://www.youtube.com/@EGO', 'https://youtube.com.exemple.fr/watch?v=eMn43As24Bo', 'https://youtu.be/court'])
      expect(idVideo(l)).toBeNull()
  })
})
