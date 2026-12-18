import { buildArgentineCatalogProfile, type ArgentineCatalogProfileSeed } from './personProfileArgentineBatchBuilder.ts';

const seeds: ArgentineCatalogProfileSeed[] = [
	{
		slug: 'griselda-siciliani',
		name: 'Griselda Siciliani',
		roles: ['Actriz'],
		headline: 'Actriz y bailarina argentina, de la comedia televisiva al cine de Cesc Gay y Alejandro González Iñárritu.',
		spotlight: 'Su formación en danza se reconoce en el ritmo y la precisión física de sus comedias.',
		editorialBiography: [
			'Griselda Siciliani llegó a la actuación desde la danza. Se formó en la escuela de Hugo Midón y trabajó en musicales infantiles antes de hacerse conocida en la tele con Sos mi vida y Patito feo. En Para vestir santos encontró un lugar para cruzar comedia, drama y música. Años después, en Educando a Nina, le dio a Nina y a Mara maneras tan distintas de moverse y hablar que el parecido entre las dos era apenas el punto de partida.',
			'En cine, Sentimental, de Cesc Gay, le valió una nominación al Goya como actriz revelación. Alejandro González Iñárritu la convocó para Bardo, donde interpreta a Lucía, la esposa del protagonista. Con Envidiosa volvió a una comedia sostenida por sus contradicciones. En Felicidades, de Álex de la Iglesia, es la cumpleañera que tiene que bancarse la fiesta que Julián le organizó.',
		],
		awards: [
			{ label: 'Konex', category: 'Diploma al Mérito · Actriz de TV', year: 2021 },
			{ label: 'Goya', category: 'Nominación a mejor actriz revelación', work: 'Sentimental', year: 2021 },
		],
		sourceUrls: [
			'https://www.fundacionkonex.org/b5265-griselda-siciliani',
			'https://www.vogue.mx/estilo-de-vida/articulo/griselda-siciliani-biografia',
			'https://www.premiosgoya.com/pelicula/sentimental/',
			'https://as.com/tikitakas/television/la-historia-real-que-se-esconde-detras-de-envidiosa-el-nuevo-exito-de-netflix-n/',
		],
	},
	{
		slug: 'benjamin-vicuna',
		name: 'Benjamín Vicuña',
		roles: ['Actor', 'Productor'],
		headline: 'Actor chileno con una carrera entre el teatro de Santiago, la ficción argentina y las series españolas.',
		spotlight: 'Pasó del drama histórico chileno a la comedia argentina y al thriller español.',
		editorialBiography: [
			'Antes de que Herederos de una venganza lo volviera una cara familiar en la tele argentina, Benjamín Vicuña ya tenía un recorrido en las ficciones chilenas. Estudió actuación en la Universidad de Chile y fue uno de los fundadores del Centro Cultural Mori en Santiago. El teatro siguió siendo parte de su trabajo incluso cuando empezó a repartir rodajes entre varios países.',
			'En Fuga, de Pablo Larraín, interpretó a un compositor. En La memoria del agua, de Matías Bize, hizo de un padre que atraviesa un duelo en pareja. Entre esos papeles y el universo carcelario de Vis a vis en España hay bastante distancia. Felicidades lo devuelve a una historia que ya conocía del teatro argentino, esta vez como Pichón en la película de Álex de la Iglesia.',
		],
		sourceUrls: [
			'https://xn--benjaminvicua-tkb.com/album/bio/',
			'https://www.unicef.org/chile/embajadores-y-amigos-de-unicef',
			'https://cinechile.cl/pelicula/fuga/',
			'https://cineuropa.org/es/film/298425/',
		],
	},
	{
		slug: 'violeta-urtizberea',
		name: 'Violeta Urtizberea',
		roles: ['Actriz'],
		headline: 'Actriz argentina que empezó en Magazine For Fai y encontró en la comedia coral uno de sus mejores registros.',
		spotlight: 'De Florencia en Las Estrellas a Lucila en Envidiosa, hace mucho con una reacción a destiempo.',
		editorialBiography: [
			'Violeta Urtizberea empezó a actuar de chica en Magazine For Fai, el programa de humor que hacía su papá, Mex. Años después, en Las Estrellas, interpretó a Florencia, una de las cinco hermanas que se hacen cargo de un hotel. El vínculo de Florencia con Jazmín, el personaje de Julieta Nair Calvo, se volvió una de las historias más comentadas de la tira.',
			'En cine se sumó al grupo de amigos de Vóley, de Martín Piroyansky, y en el teatro hizo Quiero decir te amo en el Picadero. Como Lucila en Envidiosa, vuelve a mostrar lo que puede hacer en un elenco de comedia: una mirada o una pausa alcanzan para cambiar cómo cae lo que acaba de decir otro personaje. En Felicidades interpreta a Ayelén.',
		],
		sourceUrls: [
			'https://www.clarin.com/extra-show/tv/violeta-urtizberea-contamos-historia-gay-lugar-tierno_0_rJgrJzXMz.html',
			'https://www.infobae.com/reportajes/2025/02/21/violeta-urtizberea-me-incomoda-saludar-quedo-mal-con-medio-planeta/',
			'https://www.infobae.com/reportajes/2025/12/21/violeta-urtizberea-y-el-debate-de-la-carga-moral-de-la-maternidad-si-yo-fuese-el-padre-tendria-tres-hijos-mas/',
			'https://www.filmaffinity.com/es/name.php?name-id=369000264',
		],
	},
	{
		slug: 'mike-amigorena',
		name: 'Mike Amigorena',
		roles: ['Actor'],
		headline: 'Actor mendocino que hizo del juego de identidades el corazón de Los exitosos Pells.',
		spotlight: 'Su trabajo de comedia va del doble papel televisivo al unipersonal y al cine musical.',
		editorialBiography: [
			'Mike Amigorena nació en Maipú, Mendoza. Después de pasar por ficciones como Sin código y Sos mi vida, en Los exitosos Pells tuvo que hacer de dos personas con la misma cara: Martín, un conductor de noticiero, y Gonzalo, el actor contratado para suplantarlo. El enredo le exigía que el público reconociera en segundos quién estaba hablando. Por ese trabajo ganó el Martín Fierro como protagonista de comedia.',
			'Fuera de la tele, hizo el unipersonal La noche antes de los bosques y trabajó con Francis Ford Coppola en Tetro. También participó en Miss Tacuarembó, un musical que lleva el artificio al frente. Su lado más teatral encuentra otro lugar en Felicidades, donde interpreta a Christian en el festejo que Álex de la Iglesia va empujando hacia el caos.',
		],
		awards: [
			{ label: 'Martín Fierro', category: 'Actor protagonista de comedia', work: 'Los exitosos Pells', year: 2009 },
			{ label: 'Konex', category: 'Diploma al Mérito · Actor de Televisión', year: 2011 },
		],
		sourceUrls: [
			'https://www.fundacionkonex.org/b4340-mike-amigorena',
			'https://www.ellitoral.com/index.php/diarios/2009/08/20/escenariosysociedad/SOCI-01.html',
			'https://www.clarin.com/ultimo-momento/mike-amigorena-enchastrado-felicidad_0_SJsx9Ho06Fg.html',
		],
	},
	{
		slug: 'martin-garabal',
		name: 'Martín Garabal',
		roles: ['Actor', 'Guionista'],
		headline: 'Actor, guionista y dibujante argentino que hizo de la incomodidad una forma de hacer reír.',
		spotlight: 'El humor que ensayó con entrevistas falsas en Famoso encontró otros ritmos en la radio y en la ficción.',
		editorialBiography: [
			'En Famoso, Martín Garabal se ponía en la piel de un cronista que podía desacomodar a un invitado con una sola pregunta. La serie de entrevistas falsas salió del circuito independiente y llegó a I.Sat. A la par del dibujo, que también publicó en libros como La vida real, encontró otro lugar para la improvisación en Últimos Cartuchos, el programa de radio que hizo con Migue Granados.',
			'En División Palermo trabajó como actor y coguionista de una comedia sobre una guardia urbana. En Envidiosa, como Dani, le tocó sostener buena parte del ida y vuelta con Griselda Siciliani. Hay algo del entrevistador de Famoso que reaparece en esos trabajos: sabe dejar correr un silencio hasta que la charla se pone rara. En Felicidades se suma al festejo como Osvaldo.',
		],
		sourceUrls: [
			'https://eter.edu.ar/docentes/martin-garabal',
			'https://accion-test.1961.com.ar/2024/11/27/cultura/de-cerca/soy-un-apasionado-del-humor/',
			'https://www.lacapital.com.ar/zoom/martin-garabal-el-artista-multitasking-que-sabe-como-hacer-reir-n10002005.html/amp',
			'https://www.revistagente.com/intimos/martin-garabal-entre-la-decision-que-tomo-a-los-40-anos-y-su-sueno-mas-personal-tengo-muchas-ganas-de-ser-padre/',
			'https://about.netflix.com/es/news/division-palermo',
		],
	},
	{
		slug: 'monica-raiola',
		name: 'Mónica Raiola',
		roles: ['Actriz', 'Directora'],
		headline: 'Actriz y directora de teatro que alterna la escena independiente porteña con el cine argentino.',
		spotlight: 'Actuó con la compañía El Patrón Vázquez y también escribió, dirigió y diseñó para sus propias obras.',
		editorialBiography: [
			'En la compañía El Patrón Vázquez, Mónica Raiola trabajó con Rafael Spregelburd en obras como La escala humana y Bizarra, una saga argentina. Su oficio también pasa por lo que rodea a los actores en escena: en A pedido de mamá, además de escribir y dirigir, se ocupó del vestuario y la escenografía. Con las hermanas Marull hizo de Dora en Lo que el río hace, en el Teatro San Martín.',
			'En cine, fue Mariana en Los Marziano, de Ana Katz, y Elvira en El estudiante, de Santiago Mitre. Después pasó por La flor, de Mariano Llinás, y fue nominada al Premio Sur por El gerente. Son películas de escalas y ritmos muy distintos, de la intimidad familiar al relato por episodios. En Felicidades interpreta a Olivia, una de las invitadas al cumpleaños.',
		],
		awards: [
			{ label: 'Premio Sur', category: 'Nominación a revelación femenina', work: 'El gerente', year: 2023 },
		],
		sourceUrls: [
			'https://widget.alternativateatral.com/persona95-monica-raiola',
			'https://complejoteatral.gob.ar/storage/programacion/August2022/sclIrRuFPrk71v8rAg3R.pdf',
			'https://academiadecine.org.ar/premio-sur/premio-sur-2019/nominaciones-ps-2022/',
			'https://www.filmaffinity.com/es/name.php?name-id=821829566',
		],
	},
];

export const felicidadesPersonProfiles = Object.fromEntries(
	seeds.map((seed) => [seed.slug, buildArgentineCatalogProfile(seed)]),
);
