import {cleanup,render,waitFor} from '@testing-library/react';
import {HelmetProvider} from 'react-helmet-async';
import {afterEach,it,expect} from 'vitest';
import SeoHead from './SeoHead';
afterEach(cleanup);
it('excludes a course without leaking noindex to the next page on client navigation',async()=>{
 const view=(noIndex:boolean,path:string)=><HelmetProvider><SeoHead title="Curso" description="Descrição" path={path} noIndex={noIndex}/></HelmetProvider>;
 const {rerender}=render(view(true,'/mixologia-avancada'));
 await waitFor(()=>expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, follow'));
 rerender(view(true,'/drinkdelivery-engarrafados'));
 await waitFor(()=>expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://drinkeros.com/drinkdelivery-engarrafados'));
 expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
 rerender(view(false,'/drinkeros-xperience'));
 await waitFor(()=>expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index, follow'));
});
