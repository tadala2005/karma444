'use client';
import {useState} from 'react';
import {youtubeEmbed} from '@/lib/artist-profile';
export function VideoPlayer({url,title}:{url:string;title:string}){const [open,setOpen]=useState(false);const src=youtubeEmbed(url);if(!src)return null;return <div className="release-video">{open?<iframe title={title} src={src} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<button className="btn outline" type="button" onClick={()=>setOpen(true)}>LOAD MUSIC VIDEO</button>}</div>;}
