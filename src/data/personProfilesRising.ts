import { buildArgentineCatalogProfile, type ArgentineCatalogProfileSeed } from './personProfileArgentineBatchBuilder.ts';

const seeds: ArgentineCatalogProfileSeed[] = [
	{
		slug: 'asha-banks',
		name: 'Asha Banks',
		roles: ['Actriz'],
		headline: 'Actriz británica con formación en musicales que protagoniza la saga londinense de Culpa mía.',
		spotlight: 'Antes de hacer de Noah, pasó por el West End y por el misterio juvenil de A Good Girl’s Guide to Murder.',
		editorialBiography: [
			'Asha Banks ya trabajaba en musicales del West End de chica, donde llegó a actuar en Los miserables. Su recorrido en pantalla incluyó a Cara Ward, la amiga de Pip en A Good Girl’s Guide to Murder, una serie que pone a prueba lo que dos amigas están dispuestas a contarse cuando la investigación apunta hacia sus familias.',
			'En Culpa mía: Londres le tocó ser Noah, la joven que se muda con su mamá a Inglaterra y se cruza con Nick, el personaje de Matthew Broome. Volvió a ese papel en Your Fault: London. La primera película se apoya en lo rápido que discuten y se acercan. La segunda le da a Banks espacio para mostrar qué hace Noah con sus propios planes cuando esa relación empieza a ocupar demasiado.',
		],
		sourceUrls: [
			'https://www.aboutamazon.co.uk/news/entertainment/my-fault-london-trailer-release-date',
			'https://www.aboutamazon.co.uk/news/entertainment/your-fault-london-prime-video',
			'https://www.independenttalent.com/actors/asha-banks/',
			'https://mxmasterclass.com/student-success/',
			'https://www.netflix.com/tudum/articles/a-good-girls-guide-to-murder-release-date-cast-details',
		],
	},
	{
		slug: 'austin-abrams',
		name: 'Austin Abrams',
		roles: ['Actor'],
		headline: 'Actor estadounidense que pasó de Euphoria al terror de Zach Cregger.',
		spotlight: 'El director de Weapons volvió a convocarlo para ponerlo al frente de Resident Evil: Noche Cero.',
		editorialBiography: [
			'En Euphoria, Austin Abrams hizo de Ethan, el compañero de escuela con el que empieza a salir Kat. Después pasó por Wolfs, donde quedó en medio del operativo que intentan manejar George Clooney y Brad Pitt. En los dos casos le tocó meterse en el ritmo de intérpretes con mucho peso propio y encontrar el momento justo para incomodar la escena.',
			'Zach Cregger lo dirigió como James en Weapons y volvió a llamarlo para Resident Evil: Noche Cero. Esta vez Abrams va adelante como Bryan, un repartidor de insumos médicos que entra a Raccoon City en pleno brote. La película sigue a alguien cuyo trabajo era entregar un paquete y que tiene que improvisar sobre la marcha para salir vivo.',
		],
		sourceUrls: [
			'https://www.thewrap.com/creative-content/movies/austin-abrams-resident-evil-interview/',
			'https://www.sonypictures.com/movies/residentevil8',
			'https://apnews.com/article/025f503cd6ec254578a0102f6415d10f',
		],
	},
	{
		slug: 'christopher-briney',
		name: 'Christopher Briney',
		roles: ['Actor'],
		headline: 'Actor estadounidense que se hizo conocido por Conrad Fisher en The Summer I Turned Pretty.',
		spotlight: 'Después de la serie juvenil, llevó su costado romántico a la comedia de Rivales en la nieve.',
		editorialBiography: [
			'Christopher Briney interpretó una versión joven de Salvador Dalí en Dalíland y se volvió una cara familiar de la televisión como Conrad Fisher en The Summer I Turned Pretty. En la serie basada en Jenny Han hace de un chico que suele decir menos de lo que le pasa. También fue Aaron Samuels en la versión musical de Mean Girls.',
			'En Rivales en la nieve quedó del otro lado de una discusión más rápida, como uno de dos editores que deben compartir un auto después de quedar varados por una tormenta. Con Michelle Randolph, el romance pasa por la pelea sobre cómo llegar a destino y qué puede conseguir cada uno en el camino. La comedia le da un lugar más visible a la réplica inmediata.',
		],
		sourceUrls: [
			'https://www.tvinsider.com/people/christopher-briney/',
			'https://www.tvinsider.com/swooon/1298023/clashing-through-the-snow-christopher-briney-rom-com-director-interview/',
			'https://www.usmagazine.com/entertainment/news/tsitps-chris-briney-details-knicks-cameo-in-christmas-movie/',
		],
	},
	{
		slug: 'cooper-hoffman',
		name: 'Cooper Hoffman',
		roles: ['Actor'],
		headline: 'Actor estadounidense que debutó en Licorice Pizza y pasó al drama de resistencia de La larga marcha.',
		spotlight: 'Gregg Araki lo llevó a otro terreno como el asistente de una artista en Quiero tu sexo.',
		editorialBiography: [
			'Paul Thomas Anderson puso a Cooper Hoffman al frente de Licorice Pizza para hacer de Gary Valentine, un adolescente del Valle de San Fernando que siempre tiene un negocio en mente. Buena parte de la película avanza a la velocidad con que Gary va de una idea a la siguiente y trata de convencer a Alana de que salga con él.',
			'En La larga marcha, Hoffman hizo de Ray Garraty y compartió con David Jonsson una competencia que obliga a sus personajes a seguir caminando incluso para hablar de sus vidas. Después, en Quiero tu sexo, Gregg Araki lo eligió como Elliot, un asistente que va descubriendo cuánto poder tiene la artista que lo contrató.',
		],
		sourceUrls: [
			'https://www.sundance.org/blogs/release-rundown-what-to-watch-in-july-from-gail-daughtry-and-the-celebrity-sex-pass-to-murder-101/',
			'https://static1.squarespace.com/static/576454e629687fb39bd1f977/t/6a29c3aefb702756fee13fea/1781121966920/IWANTYOURSEXfinalnotes.pdf',
		],
	},
	{
		slug: 'dafne-keen',
		name: 'Dafne Keen',
		roles: ['Actriz'],
		headline: 'Actriz británico-española que debutó en cine como Laura en Logan y dio vida a Lyra Belacqua.',
		spotlight: 'Entre His Dark Materials, The Acolyte y Whistle pasó por la fantasía, la ciencia ficción y el terror.',
		editorialBiography: [
			'Cuando hizo de Laura en Logan, Dafne Keen tenía que marcar la distancia con el personaje de Hugh Jackman antes de que los dos empezaran a confiar el uno en el otro. La película le dio escenas de acción muy físicas y tramos largos en los que apenas hablaba. Después, en His Dark Materials, interpretó a una Lyra que avanza precisamente porque habla y pregunta hasta donde la dejen.',
			'Keen retomó a Laura en Deadpool & Wolverine y fue la aprendiz jedi Jecki Lon en The Acolyte. En Whistle se metió en una historia de terror adolescente que gira alrededor de un silbato maldito. El peligro se pone en marcha con un gesto chiquito y le toca al grupo entender qué acaban de desatar.',
		],
		sourceUrls: [
			'https://www.moviefone.com/news/whistle-exclusive-interview-dafne-keen/',
			'https://www.youtube.com/watch?v=CtVJLmmi1RM',
			'https://www.independenttalent.com/actors/dafne-keen/',
		],
	},
	{
		slug: 'david-jonsson',
		name: 'David Jonsson',
		roles: ['Actor'],
		headline: 'Actor británico premiado por BAFTA tras Rye Lane y Alien: Romulus.',
		spotlight: 'En La larga marcha compartió con Cooper Hoffman una amistad que se desarrolla literalmente a paso de caminata.',
		editorialBiography: [
			'David Jonsson pasó por Industry como Gus, un joven que aprende a moverse en el mundo de las finanzas. En Rye Lane, Raine Allen-Miller lo llevó por el sur de Londres como Dom, recién separado y dispuesto a pasar el día con una desconocida. El cambio le permitió mostrar un humor que crece a medida que el personaje baja la guardia.',
			'En Alien: Romulus interpretó a Andy, un sintético cuyo vínculo con Rain cambia cuando recibe nuevas instrucciones. Jonsson pasó de esa precisión física a la fatiga de caminar con el grupo de La larga marcha, de Francis Lawrence. En 2025 el público lo eligió para el premio a la estrella emergente de BAFTA.',
		],
		awards: [
			{ label: 'BAFTA', category: 'EE Rising Star', year: 2025 },
		],
		sourceUrls: [
			'https://www.bafta.org/stories/meet-2025s-ee-rising-star/',
			'https://www.timeout.com/london/news/david-jonsson-interview-steven-spielberg-i-was-100-percent-star-stuck-020725',
			'https://www.unitedagents.co.uk/cv/11587/acting',
		],
	},
	{
		slug: 'dominic-sessa',
		name: 'Dominic Sessa',
		roles: ['Actor'],
		headline: 'Actor estadounidense descubierto en el teatro escolar para Los que se quedan.',
		spotlight: 'Interpretó a Angus Tully antes de meterse en la juventud de Anthony Bourdain en Tony.',
		editorialBiography: [
			'Dominic Sessa hacía teatro en Deerfield Academy cuando el equipo de Alexander Payne buscó estudiantes para Los que se quedan. Terminó interpretando a Angus Tully, el alumno que su profesor y la cocinera del colegio tienen que cuidar durante las vacaciones de invierno. Compartió sus primeras escenas de cine con Paul Giamatti y Da’Vine Joy Randolph, en una película que deja espacio para que se conozcan a los tumbos.',
			'En Tony, de Matt Johnson, se puso en la piel de Anthony Bourdain antes de los libros y los viajes televisivos. Le tocó meterse en cocinas donde el futuro escritor todavía estaba aprendiendo el oficio. Es el Bourdain que escucha y absorbe las maneras de un ambiente que después iba a describir desde adentro.',
		],
		awards: [
			{ label: 'Critics Choice', category: 'Mejor intérprete joven', work: 'Los que se quedan', year: 2024 },
		],
		sourceUrls: [
			'https://www.theguardian.com/film/2026/aug/07/these-cooks-ripped-each-other-apart-dominic-sessa-on-playing-anthony-bourdain-kitchen-bullies-and-the-joys-of-being-a-70s-barfly',
			'https://www.gq-magazine.co.uk/article/dominic-sessa-tony-interview',
			'https://www.criticschoice.com/29th-annual-critics-choice-awards-list-of-nominees-and-winners-2024/',
		],
	},
	{
		slug: 'ester-exposito',
		name: 'Ester Expósito',
		roles: ['Actriz'],
		headline: 'Actriz española que pasó de los secretos de Élite al terror de Venus y El llanto.',
		spotlight: 'Volvió al centro de una adaptación juvenil como Marfil Cortés en Enfrentados: Marfil.',
		editorialBiography: [
			'Ester Expósito se hizo conocida como Carla en Élite, una estudiante que rara vez revela de entrada lo que está pensando. Jaume Balagueró la llevó a un terreno más físico en Venus, donde interpreta a una bailarina que se refugia en un edificio después de un robo. La persecución empieza afuera y el encierro cambia pronto la clase de peligro que enfrenta.',
			'En El llanto, de Pedro Martín-Calero, el miedo tiene mucho que ver con escuchar y tratar de explicar algo que otros personajes pasan por alto. Después, Enfrentados: Marfil la puso otra vez al frente de una adaptación juvenil. Como Marfil Cortés, le toca convivir con un guardaespaldas cuando su padre decide redoblar la vigilancia.',
		],
		sourceUrls: [
			'https://www.fotogramas.es/noticias-cine/a62680773/ester-exposito-actriz-el-llanto-pelicula-entrevista/',
			'https://www.rtve.es/noticias/20241023/isabel-pena-pedro-martin-calero-estrenan-llanto-violencia-machista-aterra/16298259.shtml',
			'https://larepublica.pe/cine-series/2026/09/12/reparto-de-enfrentados-marfil-guia-completa-de-actores-de-la-nueva-pelicula-con-ester-exposito-y-hugo-diego-garcia-913776',
		],
	},
	{
		slug: 'havana-rose-liu',
		name: 'Havana Rose Liu',
		roles: ['Actriz'],
		headline: 'Actriz estadounidense que pasó del encierro de No Exit a la comedia escolar de Bottoms.',
		spotlight: 'En El afinador compartió con Leo Woodall un policial que presta especial atención a cómo escuchan sus personajes.',
		editorialBiography: [
			'En No Exit, Havana Rose Liu se hizo cargo de casi toda la tensión como Darby, una joven varada por la nieve que descubre a una chica encerrada en una camioneta. En Bottoms, de Emma Seligman, hizo de Isabel, una porrista a la que el entusiasmo de otras dos alumnas arrastra hasta un club de pelea escolar.',
			'En El afinador interpretó a Ruthie, una pianista que se acerca al personaje de Leo Woodall, un afinador con sensibilidad extrema al sonido. El policial da importancia tanto a lo que se dice como a lo que se alcanza a escuchar. Para Liu fue otro cambio de tono después de la exageración deliberada de Bottoms y la vigilancia constante de No Exit.',
		],
		sourceUrls: [
			'https://www.tvinsider.com/people/havana-rose-liu/',
			'https://www.iheart.com/podcast/269-collider-ladies-night-coll-78036657/episode/havana-rose-liu-from-bottoms-breakout-340472295/',
			'https://www.20thcenturystudios.com/movies/no-exit',
		],
	},
	{
		slug: 'isabel-may',
		name: 'Isabel May',
		roles: ['Actriz'],
		headline: 'Actriz estadounidense que fue la voz de 1883 y se sumó a Scream como la hija de Sidney Prescott.',
		spotlight: 'Pasó del viaje de los Dutton al peso de un apellido dentro de una saga de terror.',
		editorialBiography: [
			'Isabel May se hizo conocida en Alexa & Katie antes de interpretar a Elsa Dutton en 1883. En esa precuela de Yellowstone, la voz de Elsa acompaña el viaje de su familia hacia el oeste y le da al relato la perspectiva de alguien que va encontrando sus propias ganas de quedarse o de seguir mientras los adultos toman las decisiones del grupo.',
			'En Scream 7 interpretó a Tatum, la hija adolescente de Sidney Prescott. Compartir escenas con Neve Campbell implicaba mostrar cuánto conoce Tatum sobre la historia de su mamá y cuánto hay que contarle todavía. Hasta el nombre hace sentir esa herencia, porque recuerda a la amiga que Sidney tenía en la primera película.',
		],
		sourceUrls: [
			'https://www.thewrap.com/creative-content/movies/isabel-may-interview-scream-7-yellowstone/',
			'https://www.cbsnews.com/video/isabel-may-on-joining-scream-franchise-and-working-with-neve-campbell/',
		],
	},
	{
		slug: 'jaafar-jackson',
		name: 'Jaafar Jackson',
		roles: ['Actor'],
		headline: 'Cantante y actor estadounidense que debutó en cine como su tío Michael Jackson.',
		spotlight: 'En Michael tuvo a su cargo tanto las actuaciones sobre el escenario como las escenas íntimas del músico.',
		editorialBiography: [
			'Antes de que lo eligieran para Michael, Jaafar Jackson venía trabajando como cantante. En Got Me Singing ya se lo podía ver al frente de un videoclip propio. Su primer largometraje le propuso otro tipo de exposición. Bajo la dirección de Antoine Fuqua, tuvo que interpretar a su tío Michael Jackson, con coreografías que el público podía reconocer desde los primeros pasos.',
			'Jaafar trabajó sobre la voz, el movimiento y la manera de ocupar el escenario en distintas etapas del músico. En las escenas fuera de los recitales, la actuación pasa por gestos más chicos, como lo que hace Michael con la mirada cuando alguien más decide por él. El estreno de la película lo ubicó entre los intérpretes revelación de 2026.',
		],
		sourceUrls: [
			'https://www.vogue.com/article/jaafar-jackson-michael-movie-premiere-press-tour',
			'https://www.nme.com/features/film-features/jaafar-jackson-audition-michael-biopic-dance-lessons-3941414',
			'https://m.media-amazon.com/images/G/01/IMDb/pr/pdf/IMDb_BestOf2026_PressRelease_FINAL.pdf',
		],
	},
	{
		slug: 'joe-locke',
		name: 'Joe Locke',
		roles: ['Actor'],
		headline: 'Actor de la Isla de Man que debutó como Charlie Spring en Heartstopper.',
		spotlight: 'Su primer personaje de pantalla lo llevó hasta un cierre cinematográfico, con Broadway y Marvel en el medio.',
		editorialBiography: [
			'Joe Locke se presentó a la convocatoria abierta de Heartstopper y consiguió su primer papel profesional como Charlie Spring. En la adaptación de Alice Oseman, el romance con Nick crece entre mensajes, recreos y charlas en voz baja. Locke hace que también se sienta lo que le cuesta a Charlie pedir ayuda cuando la historia se mete con su salud mental.',
			'Entre temporadas debutó en Broadway como Tobias en Sweeney Todd y llegó a Marvel en Agatha All Along, donde interpreta a Billy Maximoff. Los dos trabajos le pidieron sostener personajes rodeados de gente con planes que apenas empiezan a entender. En Heartstopper para siempre volvió a Charlie para cerrar la historia que le abrió la puerta a esos escenarios.',
		],
		awards: [
			{ label: 'Emmy Infantil y Familiar', category: 'Nominación a mejor actuación protagónica en un programa infantil o juvenil', work: 'Heartstopper', year: 2022 },
		],
		sourceUrls: [
			'https://www.netflix.com/tudum/articles/heartstopper-forever-cast-joe-locke-kit-connor',
			'https://www.theatermania.com/news/photos-joe-locke-takes-first-bow-as-tobias-in-sweeney-todd-on-broadway_1728137/',
			'https://www.latimes.com/entertainment-arts/tv/story/2024-10-15/agatha-all-along-teen-joe-locke-billy-wiccan-episode-5-episode-6-backstory',
			'https://www.the-independent.com/arts-entertainment/tv/features/heartstopper-joe-locke-netflix-b2062325.html',
			'https://theemmys.tv/wp-content/uploads/2022/11/CAFE-Nominations-with-Credits-2022-11-18-1800.pdf#page=28',
		],
	},
	{
		slug: 'kit-connor',
		name: 'Kit Connor',
		roles: ['Actor'],
		headline: 'Actor británico conocido por Nick Nelson en Heartstopper y por la voz de Brightbill en Robot salvaje.',
		spotlight: 'Alternó la intimidad de Heartstopper con la animación de DreamWorks y un Romeo en Broadway.',
		editorialBiography: [
			'Kit Connor ya había hecho de Elton John de chico en Rocketman cuando le tocó interpretar a Nick Nelson en Heartstopper. El jugador de rugby se acerca a Charlie y empieza a hacerse preguntas que hasta entonces había podido esquivar. Connor deja ver ese proceso en escenas de escuela muy simples, entre lo que puede decirle a Charlie y lo que todavía le cuesta decir frente a sus amigos.',
			'En Robot salvaje le puso voz a Brightbill, el ganso que crece al cuidado de Roz. En 2024 debutó en Broadway con Romeo & Juliet junto a Rachel Zegler. Después volvió a Nick en Heartstopper para siempre, con el fin de la secundaria como una prueba distinta para el vínculo.',
		],
		awards: [
			{ label: 'Emmy Infantil y Familiar', category: 'Mejor actuación protagónica en un programa infantil o juvenil', work: 'Heartstopper', year: 2022 },
		],
		sourceUrls: [
			'https://www.independenttalent.com/actors/kit-connor/',
			'https://www.netflix.com/tudum/articles/heartstopper-movie-alice-oseman-plot-news',
			'https://theemmys.tv/wp-content/uploads/2022/12/CAFE-Winners-december-11.pdf#page=8',
		],
	},
	{
		slug: 'lorenzo-ferro',
		name: 'Lorenzo Ferro',
		roles: ['Actor', 'Director'],
		headline: 'Actor y realizador argentino que debutó como Robledo Puch en El Ángel.',
		spotlight: 'Después de trabajar con Luis Ortega y Federico Luis, compartió la dirección de El tren fluvial.',
		editorialBiography: [
			'En El Ángel, Lorenzo Ferro interpretó a Carlos Robledo Puch sin volverlo un personaje solemne. Luis Ortega lo filmó bailando y entrando a casas con una desenvoltura que hace más inquietante la violencia. El papel fue su debut en cine. Más adelante, en Simón de la montaña, Federico Luis lo puso junto a un grupo de jóvenes con quienes Simón intenta construir su lugar.',
			'Esa película ganó el Gran Premio de la Semana de la Crítica de Cannes en 2024. Ferro también se puso detrás de cámara. En El tren fluvial compartió la dirección con Lucas A. Vignale y el proyecto pasó por el BAFICI, una ampliación de su recorrido por el cine independiente argentino.',
		],
		sourceUrls: [
			'https://bafici.org/director/lorenzo-ferro-lucas-a-vignale/',
			'https://atalantecinema.com/director/lorenzo-ferro/',
			'https://www.semainedelacritique.com/en/edition/2024/prizes-and-awards-winners',
			'https://complejoteatral.gob.ar/produccion/el-tren-fluvial-2/',
		],
	},
	{
		slug: 'manu-rios',
		name: 'Manu Ríos',
		roles: ['Actor'],
		headline: 'Actor español que se hizo conocido por Patrick en Élite y pasó al drama hospitalario de Respira.',
		spotlight: 'También trabajó con Pedro Almodóvar y se sumó a la nueva versión de Mi querida señorita.',
		editorialBiography: [
			'Manu Ríos ya tenía un público por los covers que subía a internet cuando entró a Élite como Patrick Blanco. En Las Encinas, Patrick llegaba a un grupo que ya traía varias temporadas de enredos y enseguida cambiaba los vínculos entre sus compañeros. Después, Pedro Almodóvar lo convocó para Extraña forma de vida, su corto del oeste con Ethan Hawke y Pedro Pascal.',
			'En Respira interpreta a Biel, un residente que intenta hacer pie en un hospital público en crisis. La serie le da otro tipo de urgencia a las escenas que comparte con los adultos del elenco. Con Mi querida señorita, de Fernando González Molina, se sumó a una nueva lectura de una película española de los setenta.',
		],
		sourceUrls: [
			'https://about.netflix.com/es_es/news/netflix-reveals-the-cast-and-announces-the-start-of-production-for-my',
			'https://about.netflix.com/en/news/filming-begins-on-the-third-and-final-season-of-breathless',
			'https://www.wmagazine.com/culture/elite-manu-rios-netflix-interview',
			'https://www.youtube.com/watch?v=NZYM__mOzVQ',
		],
	},
	{
		slug: 'mason-thames',
		name: 'Mason Thames',
		roles: ['Actor'],
		headline: 'Actor estadounidense que hizo de Finn en El teléfono negro y de Hipo en Cómo entrenar a tu dragón.',
		spotlight: 'Pasó de actuar en un sótano bajo amenaza a construir una amistad con un dragón frente a cámara.',
		editorialBiography: [
			'Mason Thames tuvo su primer gran papel de cine en El teléfono negro, de Scott Derrickson. Como Finn, tenía que reaccionar a voces de chicos que llegaban por un teléfono desconectado mientras permanecía encerrado en un sótano. Volvió al personaje en la secuela, donde la experiencia de Finn cambia la forma en que se relaciona con su hermana Gwen.',
			'En la versión con actores de Cómo entrenar a tu dragón, Dean DeBlois lo eligió para interpretar a Hipo. Ahí la relación que lleva la película también se arma con algo fuera de su alcance, el dragón Chimuelo. Thames deja que la curiosidad del chico le gane de a poco al miedo, hasta que acercarse al animal empieza a tener sentido.',
		],
		sourceUrls: [
			'https://www.universalpicturesathome.com/movies/the-black-phone',
			'https://produk.universalpictures.com/micro/black-phone-2',
			'https://www.universalpicturesathome.com/movies/how-to-train-your-dragon-2025',
		],
	},
	{
		slug: 'matthew-broome',
		name: 'Matthew Broome',
		roles: ['Actor'],
		headline: 'Actor británico que salió de Guildhall para pasar de The Buccaneers a la saga Culpa mía: Londres.',
		spotlight: 'Sus dos papeles más visibles llevan el romance a mundos separados por más de un siglo.',
		editorialBiography: [
			'Matthew Broome se formó en Guildhall y actuó en Scandaltown, de Mike Bartlett, en el teatro Lyric Hammersmith. En The Buccaneers pasó a la Inglaterra de fines del siglo XIX como Guy Thwarte. Su personaje se acerca a Nan en un círculo donde una charla a solas o una carta pueden pesar tanto como una declaración pública.',
			'Como Nick en Culpa mía: Londres, cambió la ropa de época por el mundo de las carreras y las peleas clandestinas. La adaptación de Mercedes Ron lo puso junto a Asha Banks, y los dos retomaron sus papeles en Your Fault: London. Broome aprovecha los cruces con Noah para dejar a la vista lo rápido que se le cae a Nick la actitud despreocupada.',
		],
		sourceUrls: [
			'https://www.unitedagents.co.uk/matthew-broome/',
			'https://www.aboutamazon.co.uk/news/entertainment/your-fault-london-prime-video',
		],
	},
	{
		slug: 'maya-hawke',
		name: 'Maya Hawke',
		roles: ['Actriz'],
		headline: 'Actriz y música estadounidense, de Robin en Stranger Things a la voz de Ansiedad en Intensamente 2.',
		spotlight: 'En papeles muy distintos aprovecha la misma facilidad para hablar a toda velocidad sin perder la intención de cada frase.',
		editorialBiography: [
			'Antes de ponerse el uniforme de la heladería de Stranger Things, Maya Hawke interpretó a Jo March en la miniserie británica Little Women. Como Robin Buckley, encontró su lugar en Hawkins en buena medida por el ida y vuelta con Steve. En la tercera temporada comparten turno, descifran mensajes y terminan hablando de cosas que ninguno esperaba contarle al otro.',
			'En Intensamente 2 usó esa velocidad para darle voz a Ansiedad, una emoción convencida de que puede anticiparse a cualquier problema de Riley. También se sumó a Los juegos del hambre: Amanecer en la cosecha como Wiress. Entre rodajes siguió grabando música, con discos como Blush y Chaos Angel, donde se la escucha trabajar con un ritmo mucho más calmo.',
		],
		sourceUrls: [
			'https://www.netflix.com/tudum/articles/maya-hawke-series-movies-watch-list',
			'https://lumiere-a.akamaihd.net/v1/documents/inside_out_2_production_notes_updated_final_05-23-2024_739b6142.pdf',
			'https://www.radiotimes.com/movies/sunrise-on-the-reaping-cast-hunger-games-prequel/',
		],
	},
	{
		slug: 'mckenna-grace',
		name: 'Mckenna Grace',
		roles: ['Actriz'],
		headline: 'Actriz estadounidense que pasó de Gifted a protagonizar la vuelta de Los cazafantasmas.',
		spotlight: 'Después de interpretar a Phoebe Spengler, se sumó a Los juegos del hambre como Maysilee Donner.',
		editorialBiography: [
			'De chica, Mckenna Grace hizo de Mary en Gifted, una alumna con facilidad para las matemáticas alrededor de la cual discuten todos los adultos. Años después, como Phoebe Spengler en Ghostbusters: Afterlife, le dio a otra chica curiosa su propia forma de revisar el mundo. A Phoebe la delata el entusiasmo con el que se acerca a un aparato que el resto preferiría dejar quieto.',
			'Los juegos del hambre: Amanecer en la cosecha la llevó al Distrito 12 como Maysilee Donner, una de las tributos que comparte edición con Haymitch. En la entrevista que dio sobre el papel contó que conocía la saga desde antes del casting. Entre una franquicia y la otra, también llevó su trabajo hacia historias de familia más ásperas como Aniversario.',
		],
		sourceUrls: [
			'https://www.teenvogue.com/story/mckenna-grace-new-hollywood-2025-cover-interview',
			'https://www.eonline.com/ca/news/1416658/mckenna-grace-cast-in-sunrise-on-the-reaping',
		],
	},
	{
		slug: 'nico-parker',
		name: 'Nico Parker',
		roles: ['Actriz'],
		headline: 'Actriz británica premiada en Sundance por Suncoast y elegida para interpretar a Astrid.',
		spotlight: 'De The Last of Us a Cómo entrenar a tu dragón, encuentra rápido el lugar de su personaje dentro de una familia o un grupo.',
		editorialBiography: [
			'Nico Parker debutó en cine en Dumbo, de Tim Burton, y en el primer episodio de The Last of Us interpretó a Sarah Miller, la hija de Joel. Esa historia se apoya en poco tiempo compartido entre padre e hija, y Parker consigue que la relación tenga vida antes de que la serie muestre la dimensión de la catástrofe.',
			'Como Doris en Suncoast, se puso al frente de un drama sobre una adolescente que quiere tener su propia vida mientras acompaña a su hermano enfermo. El jurado de Sundance distinguió su actuación en 2024. Después cambió de escala con Astrid en Cómo entrenar a tu dragón, una competidora que obliga a Hipo a poner a prueba sus ideas.',
		],
		awards: [
			{ label: 'Sundance', category: 'Premio especial del jurado a la actuación revelación', work: 'Suncoast', year: 2024 },
		],
		sourceUrls: [
			'https://www.sundance.org/blogs/2024-sundance-film-festival-announces-award-winners/',
			'https://www.universalpicturesathome.com/movies/how-to-train-your-dragon-2025',
			'https://en.wikipedia.org/wiki/Nico_Parker',
		],
	},
	{
		slug: 'noah-jupe',
		name: 'Noah Jupe',
		roles: ['Actor'],
		headline: 'Actor británico que creció entre el suspenso de Un lugar en silencio y el drama familiar de Hamnet.',
		spotlight: 'Se estrenó en el West End con Romeo & Juliet después de trabajar con Chloé Zhao.',
		editorialBiography: [
			'Noah Jupe actuaba desde chico cuando hizo de Marcus Abbott en Un lugar en silencio. Como cada ruido podía poner a la familia en peligro, buena parte de lo que le pasa a Marcus se juega en cómo mira a sus padres y cuándo se anima a moverse. Después sumó a su recorrido papeles en Contra lo imposible y en la segunda parte de la historia de los Abbott.',
			'En Hamnet, Chloé Zhao lo eligió como el actor que interpreta a Hamlet en la obra que cierra la película. Jupe también pasó al escenario con Romeo & Juliet en el West End. En La muerte de Robin Hood se sumó a otra lectura de un relato conocido, esta vez bajo la dirección de Michael Sarnoski.',
		],
		sourceUrls: [
			'https://www.whatsonstage.com/stage-names/noah-jupe/',
			'https://www.focusfeatures.com/hamnet',
			'https://www.elle.com/uk/life-and-culture/a70087910/hamnet-noah-jupe/',
			'https://www.thewrap.com/brothers-noah-and-jacobi-jupe-hamnet-interview/',
			'https://www.youtube.com/watch?v=ii1gTLxWukk',
		],
	},
	{
		slug: 'odessa-azion',
		name: 'Odessa A\'zion',
		roles: ['Actriz'],
		headline: 'Actriz estadounidense que pasó del terror de Until Dawn a compartir el centro de Marty Supreme.',
		spotlight: 'Entre Grand Army e I Love LA encontró personajes que vuelven incómoda cualquier conversación.',
		editorialBiography: [
			'Odessa A’zion ya había pasado por la escuela pública neoyorquina de Grand Army y por el terror de Hellraiser antes de tener dos papeles muy visibles casi al mismo tiempo. En I Love LA interpreta a Tallulah, una influencer capaz de alterar una reunión apenas entra. En Until Dawn, en cambio, su personaje queda atrapado en una noche que vuelve a empezar cada vez que el grupo muere.',
			'Josh Safdie la eligió para Marty Supreme después de una audición que grabó mientras trabajaba en Budapest. Como Rachel Mizler, amiga de la infancia de Marty, conoce demasiado bien al personaje de Timothée Chalamet como para dejarse impresionar por cada promesa. A’zion sostiene ese vínculo cuando la película acelera y todos hablan al mismo tiempo.',
		],
		sourceUrls: [
			'https://www.elle.com/culture/movies-tv/a69858845/odessa-azion-marty-supreme-interview/',
			'https://www.harpersbazaar.com/culture/film-tv/a69813664/odessa-azion-marty-supreme-i-love-la-interview-2025/',
		],
	},
	{
		slug: 'sophie-nelisse',
		name: 'Sophie Nélisse',
		roles: ['Actriz'],
		headline: 'Actriz canadiense que empezó en el cine francófono y ganó otra audiencia con Yellowjackets.',
		spotlight: 'Interpretó a la joven Shauna y pasó del drama de supervivencia al terror de Whistle.',
		editorialBiography: [
			'De chica, Sophie Nélisse hizo de Alice en Monsieur Lazhar y protagonizó La ladrona de libros como Liesel. Pasar del cine francófono de Quebec a una película hablada en inglés amplió temprano su recorrido. Años después, Yellowjackets le dio a Shauna en la adolescencia, antes de que las decisiones del grupo en el bosque se vuelvan recuerdos que sus versiones adultas intentan administrar.',
			'En Heated Rivalry se corrió de ese mundo para interpretar a Rose Landry, una actriz que se cruza con el protagonista del romance. Whistle la llevó de vuelta al terror, esta vez en un elenco con Dafne Keen. El interés está en ver cómo cada una reacciona cuando la amenaza del silbato empieza a ser personal.',
		],
		awards: [
			{ label: 'Genie', category: 'Mejor actriz de reparto', work: 'Monsieur Lazhar', year: 2012 },
		],
		sourceUrls: [
			'https://globalnews.ca/video/11651816/heated-rivalry-star-talks-new-movie-and-more/',
			'https://heated-rivalry.com/wp-content/uploads/2026/02/hollywoodreporter_02182026.pdf',
			'https://younghollywood.com/videos/tvfilm/up-close/sophie-nlisse-talks-new-film-whistle-heated-rivalry-yellowjackets.html',
			'https://www.paramountplus.com/shows/yellowjackets/cast/217714/',
			'https://globalnews.ca/news/220340/acclaimed-dramedy-monsieur-lazhar-collects-top-prizes-at-genie-awards/',
		],
	},
	{
		slug: 'whitney-peak',
		name: 'Whitney Peak',
		roles: ['Actriz'],
		headline: 'Actriz ugandesa y canadiense que pasó de Gossip Girl al Distrito 12 en Los juegos del hambre.',
		spotlight: 'Interpretó a Zoya Lott en televisión y a Lenore Dove Baird en Amanecer en la cosecha.',
		editorialBiography: [
			'Whitney Peak nació en Uganda y se mudó a Canadá de chica. Tras pasar por Chilling Adventures of Sabrina, se hizo conocida como Zoya Lott en la nueva Gossip Girl. Ahí entraba a un colegio donde casi todos sabían cómo sobrevivir a los rumores y a la vigilancia en redes. En Hocus Pocus 2 cambió esos códigos por la comedia sobrenatural de las hermanas Sanderson.',
			'En Thrash interpretó a Dakota, una chica que se queda en su pueblo durante una tormenta. Los juegos del hambre: Amanecer en la cosecha la llevó a un mundo distinto como Lenore Dove Baird, la chica del Distrito 12 cuya relación con Haymitch le da al relato una vida fuera de la arena.',
		],
		sourceUrls: [
			'https://www.radiotimes.com/movies/whitney-peak-profile-age-instagram-explained/',
			'https://www.netflix.com/tudum/articles/thrash-release-date-cast-news',
			'https://www.radiotimes.com/movies/sunrise-on-the-reaping-cast-hunger-games-prequel/',
		],
	},
	{
		slug: 'xochitl-gomez',
		name: 'Xochitl Gomez',
		roles: ['Actriz'],
		headline: 'Actriz estadounidense que hizo de America Chavez en Marvel y volvió al mundo de Dr. Seuss con El gato con sombrero.',
		spotlight: 'El paso por The Baby-Sitters Club le dio un primer papel de grupo antes del salto al cine de superhéroes.',
		editorialBiography: [
			'Xochitl Gomez empezó en el teatro juvenil, donde una de sus primeras experiencias fue una versión de Seussical. En la primera temporada de The Baby-Sitters Club interpretó a Dawn Schafer, una chica que llega al grupo con sus propias ideas sobre cómo organizar las cosas. Después, Sam Raimi la dirigió como America Chavez en Doctor Strange en el multiverso de la locura.',
			'America abre portales que todavía no sabe controlar, y Gomez le da a esa falta de práctica un nerviosismo que se siente incluso en las escenas más grandes. Para El gato con sombrero volvió al universo de Dr. Seuss desde la animación y compartió elenco de voces con Bill Hader y America Ferrera.',
		],
		sourceUrls: [
			'https://www.elle.com/culture/movies-tv/a73672740/xochitl-gomez-hollywood-rising-interview-2026/',
			'https://www.elle.com/culture/movies-tv/a73725589/elle-hollywood-rising-2026/',
		],
	},
];

export const risingPersonProfiles = Object.fromEntries(
	seeds.map((seed) => [seed.slug, buildArgentineCatalogProfile({ ...seed, skipCineNacional: true })]),
);
