(function () {
  const split = (text) => text.split(';').map((name) => name.trim()).filter(Boolean);

  const SOURCE = {
    br: {
      craque: `Kevin Viveros; Matheus Pereira; Fabrício Bruno; Kaio Jorge; Gerson; Lucas Romero; Memphis Depay; Rodrigo Garro; Josué; Agustín Rossi; Giorgian de Arrascaeta; Jorge Carrascal; Jorginho; Léo Ortiz; Léo Pereira; Lucas Paquetá; Pedro; Samuel Lino; Erick Pulgar; Nicolás de la Cruz; Andreas Pereira; Gustavo Gómez; José Manuel López; Vitor Roque; Joaquín Piquerez; Jhon Arias; Paulo Henrique; Reinaldo; Neymar; Gabriel Barbosa; Luciano Juba; Carlos Vinícius`,
      bom: `Mycael; Juan Felipe Aguirre; Everson; Gustavo Scarpa; Alan Franco; Renan Lodi; Lyanco; Mateo Cassierra; Dudu; Tomás Cuello; Victor Hugo; Maycon; Everton Ribeiro; Jean Lucas; Erick Pulga; Willian José; Rodrigo Nestor; Danilo; Alex Telles; Arthur Cabral; Álvaro Montoro; Hakim Ziyech; Vitinho; Cleiton; Tiago Volpi; Hugo Souza; Breno Bidon; André; Yuri Alberto; Matheuzinho; Matheus Bidu; Jesse Lingard; Pedro Rocha; William; Matheus Henrique; Luis Sinisterra; Jonathan Jesus; Lucas Villalba; Bruno Henrique; Gonzalo Plata; Alex Sandro; Ayrton Lucas; Guillermo Varela; Emerson Royal; Luiz Araújo; Vitão; Saúl Ñíguez; Fábio; Thiago Silva; Jefferson Savarino; Hulk; Germán Cano; John Kennedy; Martinelli; Guilherme Arana; Luciano Acosta; Weverton; Cristian Pavón; Alan Patrick; Sergio Rochet; Alexandro Bernabei; Johan Carbonero; Walter; Carlos Miguel; Marlon Freitas; Murilo; Felipe Anderson; Mauricio; Ramón Sosa; Agustín Giay; Alexander Barboza; Lucas Evangelista; Philippe Coutinho; Gabriel Brazão; Arthur Melo; Rony; Lucas Moura; Jonathan Calleri; Luciano; Marcos Antônio; Damián Bobadilla; Rafael; Léo Jardim; Lucas Piton; Andrés Gómez; Facundo Colidio; Robert Renan; Alan Lescano; Alejo Veliz; Artur; Bernard; Carlos Cuesta; Christian Oliva; Cuiabano; Guillermo Maripán; Gabriel Taliari; Gabriel Bontempo; Hércules; Khellven; Lucas Esquivel; Marlon; Matheus Cunha; Matheus Martins; Nahuel Ferraresi; Rodrigo Castillo; Samuel Xavier; Santiago Sosa; Thiago Mendes; Wendell; Willian Arão; Francis Amuzu; Kevin Serna; Keny Arroyo; Isidro Pitta; Emmanuel Martínez; Cristian Medina; Lucas Arcanjo; Gabriel Paulista; Lucas Veríssimo; Renê; Jajá; Giovanni Augusto; Erick; Igor Formiga; Agustín Canobbio; Lucas Barbosa; Andrew; Carlos Coronel; Cássio; Gabriel Pec`,
      regular: `Breno Lopes; Claudio Spinelli; Fagner; Fred; Juninho Capixaba; Gustavo Henrique; Rafael Tolói; Rodinei; Santos; Ronaldo; Everton; Marcinho; Nonato; Danielzinho; Eduardo; Reinier; Baralhas; Raniele; Evertton Araújo; Luan Peres; Nicolás Acevedo; Lucas Ramon; Igor Vinícius; Gilberto; Gonzalo Escobar; Gabriel Rojas; Gastón Benavídez; Agustín Sant'Anna; João Victor; Sabino; Nuno Moreira; Wallace Yan; Marllon; Julián Millán; Juan Pablo Freytes; Emanuel Brítez; José Luis Rodríguez; Otávio; Léo Vieira; Pedro Rangel; Domingos Duarte; Gabriel Grando; Guido Herrera; Ryan Francisco; Tetê`,
    },
    eu: {
      craque: `Bukayo Saka; David Raya; Declan Rice; Gabriel; Martin Ødegaard; Jan Oblak; Julián Alvarez; Marcos Llorente; Cristian Romero; Lamine Yamal; Pedri; Raphinha; Rodri; Jules Koundé; Harry Kane; Michael Olise; Luis Díaz; Jamal Musiala; Joshua Kimmich; Dayot Upamecano; Cole Palmer; Moisés Caicedo; Emiliano Martínez; Nico Schlotterbeck; Gregor Kobel; Lautaro Martínez; Alessandro Bastoni; Nicolò Barella; Virgil van Dijk; Alisson; Florian Wirtz; Alexander Isak; Dominik Szoboszlai; Erling Haaland; Gianluigi Donnarumma; Rúben Dias; Marc Guéhi; Josko Gvardiol; Bruno Fernandes; Mike Maignan; Kevin De Bruyne; Scott McTominay; Achraf Hakimi; Désiré Doué; Fabián Ruiz; Ferran Torres; João Neves; Khvicha Kvaratskhelia; Marquinhos; Nuno Mendes; Ousmane Dembélé; Vitinha; Willian Pacho; Thibaut Courtois; Jude Bellingham; Kylian Mbappé; Vinicius Junior; Federico Valverde; Marc Cucurella; Diogo Costa; Arda Güler; Adrien Rabiot; Alejandro Grimaldo; Álex Baena; Antoine Semenyo; Christian Pulisic; Fermín López; João Pedro; Marcus Thuram; Morgan Rogers; Patrik Schick; Rayan Cherki; Serhou Guirassy; Vangelis Pavlidis; William Saliba`,
      bom: `Ben White; Bruno Guimarães; Eberechi Eze; Jurriën Timber; Kai Havertz; Martín Zubimendi; Mikel Merino; Noni Madueke; Piero Hincapié; Riccardo Calafiori; Viktor Gyökeres; Ademola Lookman; Alexander Sørloth; Dávid Hancko; Pablo Barrios; Alejandro Balde; Anthony Gordon; Dani Olmo; Frenkie de Jong; Joan García; João Cancelo; Edmond Tapsoba; Alphonso Davies; Jonathan Tah; Min-jae Kim; Konrad Laimer; Manuel Neuer; Serge Gnabry; João Palhinha; Felix Nmecha; Julian Ryerson; Levi Colwill; Maxence Lacroix; Pedro Neto; Reece James; Hakan Çalhanoğlu; Federico Dimarco; Manuel Akanji; Bremer; Kenan Yıldız; Randal Kolo Muani; Pierre Kalulu; Guglielmo Vicario; Alexis Mac Allister; Bradley Barcola; Cody Gakpo; Jeremie Frimpong; Ryan Gravenberch; Ronald Araújo; Elliot Anderson; Enzo Fernández; Iliman Ndiaye; Jérémy Doku; Matheus Nunes; Phil Foden; Bryan Mbeumo; Lisandro Martínez; Matheus Cunha; Luka Modrić; Gonçalo Ramos; Giovanni Di Lorenzo; Frank Anguissa; Stanislav Lobotka; Joelinton; Sven Botman; Lucas Hernández; Aurélien Tchouaméni; Antonio Rüdiger; Bernardo Silva; Dean Huijsen; Eduardo Camavinga; Ibrahima Konaté; Trent Alexander-Arnold; Álvaro Carreras; Sandro Tonali; Pedro Porro; Micky van de Ven; Mohammed Kudus; Omar Marmoush; Brahim Díaz; Jonathan David; Samu Aghehowa; Nick Woltemade; Denzel Dumfries; Morten Hjulmand; Matvey Safonov; Marcus Rashford; Youri Tielemans; Aleix García; Ezri Konsa; Alan Varela; Karim Adeyemi; Moussa Diaby; Marcos Senesi; Harvey Barnes; Ismael Saibari; Matteo Politano; Miguel Gutiérrez; Pepê; Alessandro Buongiorno; Anatoliy Trubin; Éder Militão; Giorgi Mamardashvili; Hugo Ekitiké; Lucas Chevalier; Matthijs de Ligt; Rodrygo; Wojciech Szczęsny`,
      reserva: `Andriy Lunin; Sven Ulreich; Neto; Pietro Terracciano; Martin Dúbravka; Kepa Arrizabalaga; Jonas Urbig; Josep Martínez; Juan Musso; Mark Flekken; Senne Lammens; Dominik Livakovic; Kamil Grabara; Lukas Hornicek; Ivan Provedel`,
      base: 'regular',
    },
    kings: {
      craque: `Kelvin Oliveira; Andreas Vaz; Davi Ilario; Lipão Pinheiro; Leleti Garcia; Luan 'Mestre'; Matheus 'Dedo'`,
      bom: `João Pedro; João Pelegrini; Jefferson 'Gegeu'; Christian Santos; Gabriel Medeiros; Daniel Shiraishi; Luiggi Longo;
        Williams 'Vassoura'; Henrique Wruck; Everton 'Chiclete' Araújo; Lucas 'L7'; Leonardo 'Belletti'; Álex Guti; Carlos 'Ferrão'; Chay Medeiros; Walid Jaadi; Aleix Martí; Dani Liñares; Gerard Nolla`,
      base: 'regular',
    },
    maiores: {
      craque: `Pelé; Diego Maradona; Lionel Messi; Cristiano Ronaldo; Ronaldo; Ronaldinho; Zinédine Zidane; Johan Cruyff;
        Franz Beckenbauer; Alfredo Di Stéfano; Ferenc Puskás; Garrincha; Eusébio; Michel Platini; Marco van Basten; Zico; Romário;
        Thierry Henry; Xavi; Andrés Iniesta; Paolo Maldini; Franco Baresi; Cafu; Roberto Carlos; Lev Yashin; Gianluigi Buffon;
        Iker Casillas; Bobby Moore; Gerd Müller; George Best; Bobby Charlton; Kaká; Rivaldo; Ruud Gullit; Lothar Matthäus;
        Karl-Heinz Rummenigge; Kylian Mbappé; Erling Haaland; Neymar; Luka Modrić; Philipp Lahm; Sergio Ramos; Manuel Neuer; Didi;
        Nilton Santos; Carlos Alberto Torres; Jairzinho; Rivellino; Sócrates; Falcão; Kenny Dalglish; Zlatan Ibrahimović;
        Andriy Shevchenko; Fabio Cannavaro; Alessandro Nesta; Andrea Pirlo; Roberto Baggio; Francesco Totti; Karim Benzema;
        Robert Lewandowski; Samuel Eto'o; Dennis Bergkamp; Peter Schmeichel; Gordon Banks`,
      bom: `Johan Neeskens; Ruud Krol; Cesc Fàbregas; Patrick Vieira; Robin van Persie; Antoine Griezmann; Carles Puyol; Daniel Alves;
        Gerard Piqué; Hristo Stoichkov; Michael Laudrup; Luis Suárez; Sergio Busquets; Ronald Koeman; Arjen Robben; Franck Ribéry;
        Bastian Schweinsteiger; Oliver Kahn; Sepp Maier; Paul Breitner; Juan Román Riquelme; Djalma Santos; Júnior;
        Leônidas da Silva; Zizinho; Domingos da Guia; Gérson; Tostão; Eden Hazard; Didier Drogba; Frank Lampard; John Terry;
        N'Golo Kanté; Petr Cech; Ashley Cole; Javier Zanetti; Gabriel Batistuta; Adriano; Lúcio; Wesley Sneijder; Elías Figueroa;
        Gaetano Scirea; Dino Zoff; Pavel Nedvěd; Alessandro Del Piero; Giorgio Chiellini; Lilian Thuram; Frank Rijkaard; George Weah;
        Marcel Desailly; Gianni Rivera; Raúl; Toni Kroos; Xabi Alonso; Luís Figo; Fernando Hierro; Marcelo; Gareth Bale; Pepe;
        Raphaël Varane; Thibaut Courtois; Casemiro; Claude Makélélé; Hugo Sánchez; Mario Kempes; Daniel Passarella; Roberto Ayala;
        Enzo Francescoli; Wayne Rooney; Steven Gerrard; Mohamed Salah; Virgil van Dijk; Kevin De Bruyne; Sergio Agüero; Yaya Touré;
        David Beckham; Paul Scholes; Rio Ferdinand; Nemanja Vidić; Edwin van der Sar; Eric Cantona; Ryan Giggs; Roy Keane; Rodri;
        Harry Kane; Jude Bellingham; Vinicius Junior; Alisson; Taffarel; Dida; Marcos; Rogério Ceni; Júlio César; Miroslav Klose;
        David Villa; Fernando Torres; Roberto Dinamite; Carlos Valderrama; Gheorghe Hagi; Jay-Jay Okocha; Maicon; Thiago Silva;
        Marquinhos; Juninho Pernambucano; Deco; Achraf Hakimi; Alan Shearer; Andreas Brehme; Bebeto; Careca; Carlos Tevez; Clarence Seedorf; David Silva; David Trezeguet; Davor Šuker;
    Dunga; Edgar Davids; Edinson Cavani; Fabien Barthez; Fernando Redondo; Gary Lineker; Gennaro Gattuso; Giacinto Facchetti; Gianluigi Donnarumma;
    Ian Rush; Jaap Stam; Jan Oblak; Javier Mascherano; Jordi Alba; Jürgen Klinsmann; Just Fontaine; Kevin Keegan; Laurent Blanc; Matthias Sammer;
    Mesut Özil; Michael Ballack; Paolo Rossi; Raí; Ricardo Carvalho; Rudi Völler; Ruud van Nistelrooy; Rúben Dias; Sadio Mané; Stanley Matthews;
    Ederson; Emiliano Martínez; Michael Owen; Andoni Zubizarreta; Gilmar; Bellini; Zito; Vavá; Juan Sebastián Verón; Rui Costa; Mats Hummels;
    Walter Samuel; Walter Zenga; Ubaldo Fillol; Hernán Crespo; Filippo Inzaghi; Christian Vieri; Zagallo; Trent Alexander-Arnold; Kalidou Koulibaly`,
      base: 'regular',
    },
  };

  const key = (name) => String(name ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/gi, 'o').replace(/ł/gi, 'l')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const lists = {};
  const index = {};
  const reserve = {};
  for (const [league, tiers] of Object.entries(SOURCE)) {
    lists[league] = { craque: split(tiers.craque), bom: split(tiers.bom), regular: split(tiers.regular ?? '') };
    reserve[league] = new Set(split(tiers.reserva ?? '').map(key));
    index[league] = new Map(Object.entries(lists[league]).flatMap(([tier, names]) => names.map((name) => [key(name), tier])));
  }

  function tierOf(name, mine = {}, league = null) {
    const full = key(name);
    if (!full) return null;
    if (mine[full]) return mine[full];
    if (index[league]) return index[league].get(full) ?? (reserve[league].has(full) ? null : SOURCE[league].base ?? null);
    const found = new Set(Object.values(index).map((names) => names.get(full)).filter(Boolean));
    return found.size === 1 ? [...found][0] : null;
  }

  function tierOfShort(name, mine = {}, league = null) {
    const full = key(name);
    const listed = index[league];
    if (!full || !listed || mine[full] || listed.has(full) || reserve[league].has(full)) return tierOf(name, mine, league);
    const tokens = full.split(' ');
    const found = new Set();
    for (const [other, tier] of listed) {
      const words = other.split(' ');
      if (tokens.every((t) => (t.length === 1 ? words.some((w) => w.startsWith(t)) : words.includes(t)))) found.add(tier);
    }
    return found.size === 1 ? [...found][0] : tierOf(name, mine, league);
  }

  const LEAGUES = [[/brasileir/i, 'br'], [/europeu/i, 'eu'], [/kings/i, 'kings'], [/maiores/i, 'maiores']];
  const leagueOf = (label) => LEAGUES.find(([pattern]) => pattern.test(label ?? ''))?.[1] ?? null;

  const STRENGTH = { craque: 90, bom: 84, regular: 80, fraco: 70 };
  const strength = (tier) => STRENGTH[tier] ?? 77;

  globalThis.PracadaRanking = { tierOf, tierOfShort, strength, key, lists, leagueOf };
  if (typeof module !== 'undefined') module.exports = globalThis.PracadaRanking;
})();
