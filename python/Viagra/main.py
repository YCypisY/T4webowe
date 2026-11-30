


def szyfrowanieWiagry(tekst, klucz):
    wynik =""
    j=0

    for z in tekst:
        if "A" <= z <= "Z":
            baza = ord("A")
        elif "a" <= z <= "z":
            baza = ord("a")
        else:
            wynik+=z
            continue

        kod = ord(klucz[j % len(klucz)].upper()) - ord("A")

        wynik += chr(baza + (ord(z) - baza + kod) % 26)

        j+=1

    return wynik





def main():
    tekst = "jestem pedalem"
    klucz = "pizda"

    print(szyfrowanieWiagry(tekst, klucz))


    



if __name__ == "__main__":
    main()