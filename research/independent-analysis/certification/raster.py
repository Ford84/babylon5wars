"""Isolated in-memory SVG rendering at two pixels per PDF point."""
import ctypes as c
import numpy as np
def fn(lib,name,ret,*args):
    f=getattr(lib,name);f.restype=ret;f.argtypes=args
    return f
ptr=c.c_void_p
I=c.c_int
lib=c.CDLL('librsvg-2.so.2')
load=fn(lib,'rsvg_handle_new_from_data',ptr,c.c_char_p,c.c_size_t,ptr)
draw=fn(lib,'rsvg_handle_render_document',I,ptr,ptr,ptr,ptr)
free=fn(lib,'g_object_unref',None,ptr)
surface=fn(lib,'cairo_image_surface_create_for_data',ptr,ptr,I,I,I,I)
ctx=fn(lib,'cairo_create',ptr,ptr)
destroy=fn(lib,'cairo_destroy',None,ptr)
finish=fn(lib,'cairo_surface_destroy',None,ptr)
def render_svg(raw):
    buf=np.full((1584,1224,4),255,dtype=np.uint8)
    img=surface(buf.ctypes.data,0,1224,1584,1224*4)
    cr=ctx(img)
    h=load(raw,len(raw),None)
    if not h:raise ValueError('Invalid SVG')
    try:
        if not draw(h,cr,(c.c_double*4)(0,0,1224,1584),None):raise ValueError('Rendering failed')
    finally:
        free(h);destroy(cr);finish(img)
    return buf[:,:,1].copy()
