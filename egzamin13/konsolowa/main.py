import random as rd


class ZestawKosci():
    """
        Tworzy zestaw kości.

        Argumenty:
            liczba_kosci - liczba kości,
            liczba_scian - liczba ścian kości (domyślnie 6).

        Zwraca:
            Nic.
        """
    def __init__(self, liczba_kosci, liczba_scian = 6):
        if 1 <= liczba_kosci <= 10:
            self.liczba_kosci = liczba_kosci
        else:
            raise ValueError("Nieprawidłowa liczba kości")

        if liczba_scian != 6:
            raise ValueError("Nie prawidlowa liczba scian")

        if liczba_scian in [4,6,8,10,12,20]:        
            self.liczba_scian = liczba_scian
        else:
            raise ValueError("Nie prawdilowa liczba scian")
        
        self.ostatni_rzut = []


    """
        Wykonuje rzut wszystkimi kośćmi.

        Argumenty:
            Brak.

        Zwraca:
            Listę wyników ostatniego rzutu.
    """
    def rzuc(self):
        self.ostatni_rzut.clear()
        for i in range(int(self.liczba_kosci)):
            self.ostatni_rzut.append(rd.randint(1,self.liczba_scian))

        return self.ostatni_rzut


    """
        Oblicza sumę oczek z ostatniego rzutu.

        Argumenty:
            Brak.

        Zwraca:
            Sumę wszystkich wyrzuconych oczek.
    """
    def suma_oczek(self):
        sumaOczek = 0
        for i in self.ostatni_rzut:
            sumaOczek+=i
        return sumaOczek


    """
        Zlicza wystąpienia poszczególnych wyników rzutu.

        Argumenty:
            Brak.

        Zwraca:
            Słownik z wynikami i liczbą ich wystąpień.
    """
    def histogram(self):
        slownikLiczacyWystapienia = {}
        for i in range(self.liczba_scian):
            slownikLiczacyWystapienia[i+1] = 0

        for i in self.ostatni_rzut:
            slownikLiczacyWystapienia[i] +=1

        return slownikLiczacyWystapienia


    """
        Oblicza punkty za wyniki występujące co najmniej dwa razy.

        Argumenty:
            Brak.

        Zwraca:
            Łączną liczbę zdobytych punktów.
    """
    def policz_punkty(self):
        liczba_punktow = 0
        slownik_wyliczen = self.histogram()

        for x in slownik_wyliczen:
            if slownik_wyliczen[x] >=2:
                liczba_punktow += slownik_wyliczen[x] * x

        return liczba_punktow




if __name__ == "__main__":
    while True:
        liczbaKosciUzytkownika = input("Podaj liczbe kosci(1-10): ")
        try:
            int(liczbaKosciUzytkownika)
        except:
            print("Podaj prawidlowa liczbe. Jeszcze raz.")
            continue

        if 1>int(liczbaKosciUzytkownika)>10:
            print("Podaj prawidlowa liczbe. Jeszcze raz.")
            continue

        zestawKosci = ZestawKosci(liczbaKosciUzytkownika)
        zestawKosci.rzuc()
        for i in range(len(zestawKosci.ostatni_rzut)):
            print(f"Kość {i+1}:{zestawKosci.ostatni_rzut[i]}")
        print(f"Suma oczek: {zestawKosci.suma_oczek()}")
        print(f"Liczba punktow: {zestawKosci.policz_punkty()}")

        odpowiedz = input("Czy chcesz jeszcze raz(t/n)?")
        if odpowiedz == "t":
            continue
        else:
            break
